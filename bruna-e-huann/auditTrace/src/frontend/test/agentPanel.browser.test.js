import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { setTimeout as pause } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { createApp } from '../../backend/src/app.js'

const browserBinary = process.env.AUDITTRACE_BROWSER_BIN

async function waitFor(check, description) {
  for (let attempt = 0; attempt < 240; attempt++) {
    const result = await check()
    if (result) return result
    await pause(50)
  }
  assert.fail('Tempo esgotado: ' + description)
}

async function connectBrowser(t, profile) {
  const chrome = spawn(
    browserBinary,
    [
      '--headless',
      '--no-first-run',
      '--disable-background-networking',
      '--disable-crashpad-for-testing',
      '--remote-debugging-port=0',
      '--user-data-dir=' + profile,
      'about:blank',
    ],
    { stdio: 'ignore', windowsHide: true },
  )
  let startupError
  chrome.on('error', (error) => {
    startupError = error
  })
  t.after(() => chrome.kill())

  const port = await waitFor(async () => {
    if (startupError) throw startupError
    assert.equal(
      chrome.exitCode,
      null,
      'O navegador encerrou durante a inicialização',
    )
    const file = await readFile(
      join(profile, 'DevToolsActivePort'),
      'utf8',
    ).catch(() => '')
    return file.split('\n')[0].trim()
  }, 'porta de depuração do navegador')
  const response = await fetch('http://127.0.0.1:' + port + '/json/list')
  const targets = await response.json()
  const socket = new WebSocket(
    targets.find(({ type }) => type === 'page').webSocketDebuggerUrl,
  )
  t.after(() => socket.close())
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = reject
  })

  let nextId = 0
  const requests = new Map()
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    const request = requests.get(message.id)
    if (!request) return
    requests.delete(message.id)
    if (message.error) request.reject(new Error(message.error.message))
    else request.resolve(message.result)
  }

  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++nextId
      requests.set(id, { resolve, reject })
      socket.send(JSON.stringify({ id, method, params }))
    })
}

const LAUNCHER = 'button[aria-label$="TraceBot"]'
const AGENT_TRAFFIC = /\/api\/agent|AgentPanel|agentApi/

// Execute com AUDITTRACE_BROWSER_BIN apontando para Chrome ou Chromium.
test(
  'TraceBot flutuante nas telas do sistema',
  {
    skip:
      !browserBinary &&
      'Defina AUDITTRACE_BROWSER_BIN para executar no navegador',
    timeout: 150_000,
  },
  async (t) => {
    const profile = await mkdtemp(join(tmpdir(), 'audittrace-agent-panel-'))
    const cdp = await connectBrowser(t, profile)
    const desktopViewport = () =>
      cdp('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false,
      })
    await desktopViewport()
    t.after(async () => {
      await rm(profile, { recursive: true, force: true, maxRetries: 5 })
    })

    const api = createApp({ demo: true })
    // Todas as requisições passam pelo Vite: módulos e chamadas à API.
    const seenUrls = []
    let agentDelayMs = 0
    let healthDelayMs = 0
    // Com `agentFailure`, o servidor de teste responde às perguntas com esse
    // erro, no mesmo envelope da API real (CA7.2 e CA7.3).
    let agentFailure = null
    let messageRequests = 0
    const counts = { health: 0, quota: 0 }
    const vite = await createServer({
      root: fileURLToPath(new URL('..', import.meta.url)),
      cacheDir: join(profile, 'vite-cache'),
      define: { 'import.meta.env.VITE_API_BASE_URL': '"/api"' },
      logLevel: 'error',
      server: { host: '127.0.0.1', port: 0, hmr: false },
      plugins: [
        {
          name: 'audittrace-agent-panel-api',
          configureServer(server) {
            server.middlewares.use((request, response, next) => {
              seenUrls.push(request.url)
              if (!request.url.startsWith('/api/')) return next()
              if (request.url === '/api/health') {
                counts.health += 1
                return pause(healthDelayMs).then(() => api(request, response))
              }
              if (request.url.startsWith('/api/agent/quota')) counts.quota += 1
              if (request.url.startsWith('/api/agent/messages')) {
                messageRequests += 1
                if (agentFailure) {
                  const { status, code, message } = agentFailure
                  response.statusCode = status
                  response.setHeader('Content-Type', 'application/json')
                  response.end(JSON.stringify({ error: { code, message } }))
                  return
                }
                return pause(agentDelayMs).then(() => api(request, response))
              }
              return api(request, response)
            })
          },
        },
      ],
    })
    t.after(() => vite.close())
    await vite.listen()
    const origin = 'http://127.0.0.1:' + vite.httpServer.address().port

    const evaluate = async (callback, ...args) => {
      const result = await cdp('Runtime.evaluate', {
        expression: `(${callback})(...${JSON.stringify(args)})`,
        returnByValue: true,
        awaitPromise: true,
      })
      assert.ok(
        !result.exceptionDetails,
        result.exceptionDetails?.exception?.description,
      )
      return result.result.value
    }
    const open = async (path, ready) => {
      const url = origin + path
      await cdp('Page.navigate', { url })
      await waitFor(
        () =>
          evaluate(
            (url, ready) =>
              location.href === url && Boolean(document.querySelector(ready)),
            url,
            ready,
          ),
        path,
      )
    }
    const hasLauncher = () =>
      evaluate(
        (selector) => Boolean(document.querySelector(selector)),
        LAUNCHER,
      )
    const agentTraffic = () => seenUrls.filter((url) => AGENT_TRAFFIC.test(url))
    const click = (selector) =>
      evaluate((selector) => {
        const element = document.querySelector(selector)
        element?.click()
        return Boolean(element)
      }, selector)
    const isPanelOpen = () =>
      evaluate(() => {
        const panel = document.querySelector('#tracebot-panel')
        return Boolean(panel) && !panel.hidden
      })
    const openPanel = async () => {
      if (!(await isPanelOpen())) assert.ok(await click(LAUNCHER))
      await waitFor(isPanelOpen, 'painel aberto')
    }
    const focusedElement = () =>
      evaluate(() => {
        const element = document.activeElement
        return element?.id || element?.getAttribute('aria-label') || ''
      })
    const ask = async (question) => {
      await evaluate((text) => {
        const field = document.querySelector('#agent-question')
        Object.getOwnPropertyDescriptor(
          HTMLTextAreaElement.prototype,
          'value',
        ).set.call(field, text)
        field.dispatchEvent(new Event('input', { bubbles: true }))
      }, question)
      await waitFor(
        () =>
          evaluate(() => {
            const send = document.querySelector(
              '#tracebot-panel [type="submit"]',
            )
            if (!send || send.disabled) return false
            send.click()
            return true
          }),
        'botão Enviar habilitado',
      )
    }
    const conversationText = () =>
      evaluate(
        () =>
          document.querySelector('#tracebot-panel [role="log"]')?.textContent ??
          '',
      )
    const waitForAnswer = (count) =>
      waitFor(
        () =>
          evaluate(
            (count) =>
              (document.querySelector('#tracebot-panel [role="log"]')?.children
                .length ?? 0) >= count &&
              !document.querySelector(
                '#tracebot-panel [aria-label="Gerando resposta"]',
              ),
            count,
          ),
        'resposta do TraceBot',
      )
    // Grava uma conversa longa no sessionStorage antes de a aplicação carregar.
    const seedLongConversation = async (path) => {
      await open(path, LAUNCHER)
      await evaluate(() => {
        const paragraph =
          'A R02 impede que a mesma pessoa crie e aprove uma compra. '.repeat(6)
        const messages = Array.from({ length: 16 }, (_, index) => ({
          id: crypto.randomUUID(),
          role: index % 2 === 0 ? 'user' : 'assistant',
          content:
            index % 2 === 0 ? `Pergunta ${index / 2 + 1}` : paragraph.trim(),
          createdAt: new Date().toISOString(),
          ...(index % 2 === 1 ? { coverage: 'full', sources: [] } : {}),
        }))
        sessionStorage.setItem(
          'audittrace-agent-conversation',
          JSON.stringify({
            state: {
              conversation: {
                id: crypto.randomUUID(),
                messages,
                questionCount: 8,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
              remaining: 142,
              resetsAt: new Date(Date.now() + 5 * 86_400_000).toISOString(),
            },
            version: 0,
          }),
        )
      })
      await cdp('Page.reload')
      await open(path, LAUNCHER)
    }
    const wheel = async (selector, deltaY) => {
      const point = await evaluate((selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect()
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      }, selector)
      await cdp('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: point.x,
        y: point.y,
      })
      await cdp('Input.dispatchMouseEvent', {
        type: 'mouseWheel',
        x: point.x,
        y: point.y,
        deltaX: 0,
        deltaY,
      })
    }
    const pressEscape = () =>
      cdp('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: 'Escape',
        code: 'Escape',
        windowsVirtualKeyCode: 27,
      }).then(() =>
        cdp('Input.dispatchKeyEvent', {
          type: 'keyUp',
          key: 'Escape',
          code: 'Escape',
          windowsVirtualKeyCode: 27,
        }),
      )
    const launcherActivity = () =>
      evaluate(
        () =>
          document.querySelector('#tracebot-launcher-status')?.textContent ??
          '',
      )

    await t.test(
      'nenhuma requisição ao assistente acontece antes do primeiro clique',
      async () => {
        await open('/dashboard?fonte=demo', LAUNCHER)
        await open('/politicas-e-padroes?fonte=demo', LAUNCHER)
        await open('/auditoria', LAUNCHER)
        assert.deepEqual(agentTraffic(), [])

        await evaluate(
          (selector) => document.querySelector(selector).click(),
          LAUNCHER,
        )
        await waitFor(
          () =>
            evaluate(
              () =>
                document
                  .querySelector('[role="dialog"][aria-modal="false"]')
                  ?.textContent.includes('TraceBot') ?? false,
            ),
          'painel do TraceBot aberto',
        )
        assert.ok(agentTraffic().some((url) => url.includes('AgentPanel')))
        assert.equal(
          await evaluate(
            (selector) =>
              document.querySelector(selector).getAttribute('aria-expanded'),
            LAUNCHER,
          ),
          'true',
        )
      },
    )

    await t.test(
      'Reiniciar sessão pede confirmação, cancelar mantém a conversa e confirmar a apaga',
      async () => {
        const question = 'O que é a R02?'
        await open('/dashboard?fonte=demo', LAUNCHER)
        await evaluate(
          (selector) => document.querySelector(selector).click(),
          LAUNCHER,
        )
        await waitFor(
          () =>
            evaluate(() => Boolean(document.querySelector('#agent-question'))),
          'campo de pergunta',
        )
        await evaluate((text) => {
          const field = document.querySelector('#agent-question')
          Object.getOwnPropertyDescriptor(
            HTMLTextAreaElement.prototype,
            'value',
          ).set.call(field, text)
          field.dispatchEvent(new Event('input', { bubbles: true }))
        }, question)
        await waitFor(
          () =>
            evaluate(() => {
              const send = document.querySelector('button[type="submit"]')
              if (send?.disabled) return false
              send.click()
              return true
            }),
          'botão Enviar habilitado',
        )
        const panelState = () =>
          evaluate((question) => {
            const panel = document.querySelector('#tracebot-panel')
            const log = panel.querySelector('[role="log"]')
            return {
              open: !panel.hidden,
              hasQuestion: log?.textContent.includes(question) ?? false,
              messages: log?.children.length ?? 0,
              loading: Boolean(
                panel.querySelector('[aria-label="Gerando resposta"]'),
              ),
              empty: panel.textContent.includes(
                'Pergunte sobre as regras de auditoria',
              ),
              counter: panel.textContent.includes(
                '149 de 150 perguntas restantes nesta semana',
              ),
              confirm:
                panel.querySelector('[role="alertdialog"]')?.textContent ?? '',
            }
          }, question)
        await waitFor(async () => {
          const state = await panelState()
          return state.hasQuestion && !state.loading && state.messages >= 2
        }, 'resposta do TraceBot')
        assert.equal((await panelState()).counter, true)

        const clickInPanel = (selector, label) =>
          evaluate(
            (selector, label) => {
              const button = [
                ...document.querySelectorAll('#tracebot-panel ' + selector),
              ].find(
                (item) =>
                  item.getAttribute('aria-label') === label ||
                  item.textContent.trim() === label,
              )
              button?.click()
              return Boolean(button)
            },
            selector,
            label,
          )

        assert.ok(await clickInPanel('header button', 'Reiniciar sessão'))
        let state = await panelState()
        assert.match(state.confirm, /Reiniciar sessão\?/)
        assert.match(state.confirm, /não pode ser desfeita/)
        assert.ok(await clickInPanel('[role="alertdialog"] button', 'Cancelar'))
        state = await panelState()
        assert.equal(state.confirm, '')
        assert.equal(state.hasQuestion, true)

        assert.ok(await clickInPanel('header button', 'Reiniciar sessão'))
        assert.ok(
          await clickInPanel('[role="alertdialog"] button', 'Reiniciar sessão'),
        )
        state = await panelState()
        assert.equal(state.confirm, '')
        assert.equal(state.hasQuestion, false)
        assert.equal(state.empty, true)
        assert.equal(state.open, true)
        // Reiniciar não devolve a pergunta usada na semana (CA6.10).
        assert.equal(state.counter, true)
      },
    )

    await t.test(
      'o painel não bloqueia a página e continua aberto com a conversa ao trocar de tela',
      async () => {
        await open('/dashboard?fonte=demo', LAUNCHER)
        await openPanel()
        await ask('O que é a R01?')
        await waitForAnswer(2)

        const blocking = await evaluate(() => {
          const panel = document.querySelector('#tracebot-panel')
          const link = [...document.querySelectorAll('nav a')].find((item) =>
            item.textContent.includes('Compras'),
          )
          const rect = link.getBoundingClientRect()
          const hit = document.elementFromPoint(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2,
          )
          return {
            linkReachable: link.contains(hit),
            overlay: [...document.body.querySelectorAll('*')].some(
              (element) =>
                !panel.contains(element) &&
                getComputedStyle(element).position === 'fixed' &&
                element.getBoundingClientRect().width >= innerWidth &&
                element.getBoundingClientRect().height >= innerHeight,
            ),
            bodyLocked: getComputedStyle(document.body).overflow === 'hidden',
            inert: Boolean(
              document.querySelector('main[inert], main[aria-hidden="true"]'),
            ),
          }
        })
        assert.deepEqual(blocking, {
          linkReachable: true,
          overlay: false,
          bodyLocked: false,
          inert: false,
        })

        await evaluate(() =>
          [...document.querySelectorAll('nav a')]
            .find((item) => item.textContent.includes('Compras'))
            .click(),
        )
        await waitFor(
          () => evaluate(() => location.pathname === '/compras'),
          'navegação para Compras',
        )
        assert.equal(await isPanelOpen(), true)
        assert.match(await conversationText(), /O que é a R01\?/)
      },
    )

    await t.test(
      'a roda do mouse sobre as mensagens rola a conversa',
      async () => {
        await seedLongConversation('/dashboard?fonte=demo')
        await openPanel()
        const scroller = '#tracebot-panel [data-slot="agent-messages"]'
        const metrics = () =>
          evaluate((selector) => {
            const element = document.querySelector(selector)
            return {
              top: element.scrollTop,
              max: element.scrollHeight - element.clientHeight,
              windowY: scrollY,
            }
          }, scroller)

        // A conversa abre rolada até a última mensagem (CA10.6).
        await waitFor(async () => {
          const { top, max } = await metrics()
          return max > 200 && Math.abs(top - max) <= 2
        }, 'conversa rolada até o fim')

        await wheel(scroller, -400)
        await waitFor(
          async () => (await metrics()).top < (await metrics()).max - 100,
          'a roda rola as mensagens para cima',
        )
        const before = (await metrics()).windowY
        assert.equal((await metrics()).windowY, before)

        // Fora do painel, a roda continua rolando a página.
        await evaluate(() => scrollTo(0, 0))
        await wheel('main h1', 400)
        await waitFor(
          async () => (await metrics()).windowY > 0,
          'a página de trás continua rolando',
        )
      },
    )

    await t.test(
      'Minimizar e Esc devolvem o foco ao botão sem apagar a conversa',
      async () => {
        await seedLongConversation('/dashboard?fonte=demo')
        await openPanel()
        await waitFor(
          async () => (await focusedElement()) === 'agent-question',
          'foco no campo de pergunta ao abrir',
        )

        assert.ok(await click('#tracebot-panel button[aria-label="Minimizar"]'))
        await waitFor(async () => !(await isPanelOpen()), 'painel minimizado')
        assert.equal(await focusedElement(), 'Abrir TraceBot')

        await openPanel()
        assert.match(await conversationText(), /Pergunta 8/)
        await waitFor(
          async () => (await focusedElement()) === 'agent-question',
          'foco no campo ao reabrir',
        )
        await pressEscape()
        await waitFor(async () => !(await isPanelOpen()), 'Esc minimiza')
        assert.equal(await focusedElement(), 'Abrir TraceBot')

        await openPanel()
        assert.match(await conversationText(), /Pergunta 8/)
        assert.equal(
          await evaluate(() =>
            [...document.querySelectorAll('#tracebot-panel button')].some(
              (button) =>
                /fechar/i.test(button.getAttribute('aria-label') ?? ''),
            ),
          ),
          false,
        )
      },
    )

    await t.test(
      'o botão mostra carregamento e depois resposta nova quando o painel está minimizado',
      async () => {
        await open('/dashboard?fonte=demo', LAUNCHER)
        await openPanel()
        assert.equal(await launcherActivity(), '')
        agentDelayMs = 1500
        try {
          await ask('O que é a R03?')
          assert.ok(
            await click('#tracebot-panel button[aria-label="Minimizar"]'),
          )
          await waitFor(
            async () => (await launcherActivity()) === 'Gerando resposta',
            'indicador de carregamento no botão',
          )
          await waitFor(
            async () =>
              (await launcherActivity()) === 'Nova resposta do TraceBot',
            'ponto de resposta nova no botão',
          )
        } finally {
          agentDelayMs = 0
        }
        await openPanel()
        await waitFor(
          async () => (await launcherActivity()) === '',
          'o aviso some ao reabrir',
        )
      },
    )

    await t.test('em 640 px o painel ocupa a tela inteira', async () => {
      await cdp('Emulation.setDeviceMetricsOverride', {
        width: 640,
        height: 800,
        deviceScaleFactor: 1,
        mobile: false,
      })
      try {
        await open('/dashboard?fonte=demo', LAUNCHER)
        await openPanel()
        const layout = await evaluate(() => {
          const rect = document
            .querySelector('#tracebot-panel')
            .getBoundingClientRect()
          const buttons = [
            ...document.querySelectorAll('#tracebot-panel header button'),
          ].map((button) => button.getAttribute('aria-label'))
          return {
            left: Math.round(rect.left),
            top: Math.round(rect.top),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            buttons,
            // Área visível: a barra de rolagem da página não entra na conta.
            viewportWidth: document.documentElement.clientWidth,
            viewportHeight: document.documentElement.clientHeight,
          }
        })
        assert.ok(layout.viewportWidth >= 600)
        assert.deepEqual(layout, {
          left: 0,
          top: 0,
          width: layout.viewportWidth,
          height: layout.viewportHeight,
          buttons: ['Reiniciar sessão', 'Minimizar'],
          viewportWidth: layout.viewportWidth,
          viewportHeight: layout.viewportHeight,
        })
      } finally {
        await desktopViewport()
      }
    })

    await t.test(
      'a primeira abertura aquece a API e mostra a cota antes da primeira pergunta',
      async () => {
        // Navegador novo para o assistente: sem código anônimo e sem conversa.
        await open('/dashboard?fonte=demo', LAUNCHER)
        await evaluate(() => {
          localStorage.removeItem('audittrace-agent-client')
          sessionStorage.removeItem('audittrace-agent-conversation')
        })
        await cdp('Page.reload')
        await open('/dashboard?fonte=demo', LAUNCHER)
        await open('/politicas-e-padroes?fonte=demo', LAUNCHER)
        counts.health = 0
        counts.quota = 0
        healthDelayMs = 1500

        try {
          assert.ok(await click(LAUNCHER))
          await waitFor(
            () =>
              evaluate(
                () =>
                  document
                    .querySelector('#tracebot-panel')
                    ?.textContent.includes('Preparando o assistente') ?? false,
              ),
            'aviso de preparação do assistente',
          )
          assert.equal(
            await evaluate(
              () => document.querySelector('#agent-question').disabled,
            ),
            true,
          )
        } finally {
          healthDelayMs = 0
        }

        await waitFor(
          () =>
            evaluate(() => {
              const panel = document.querySelector('#tracebot-panel')
              return (
                !panel.querySelector('#agent-question').disabled &&
                panel.textContent.includes(
                  '150 de 150 perguntas restantes nesta semana',
                )
              )
            }),
          'campo liberado e cota lida do servidor',
        )
        assert.doesNotMatch(
          await evaluate(
            () => document.querySelector('#tracebot-panel').textContent,
          ),
          /renova em/,
        )
        assert.deepEqual(counts, { health: 1, quota: 1 })

        // Minimizar e reabrir não repete o aquecimento nem a leitura da cota.
        assert.ok(await click('#tracebot-panel button[aria-label="Minimizar"]'))
        await openPanel()
        await pause(300)
        assert.deepEqual(counts, { health: 1, quota: 1 })
      },
    )

    // Conversa vazia, painel aberto e campo liberado.
    const openEmptyPanel = async () => {
      await open('/dashboard?fonte=demo', LAUNCHER)
      await evaluate(() =>
        sessionStorage.removeItem('audittrace-agent-conversation'),
      )
      await cdp('Page.reload')
      await open('/dashboard?fonte=demo', LAUNCHER)
      await openPanel()
      await waitFor(
        () =>
          evaluate(() => !document.querySelector('#agent-question').disabled),
        'campo de pergunta liberado',
      )
    }
    const questionFieldValue = () =>
      evaluate(() => document.querySelector('#agent-question').value)
    const requestErrorCard = (title) =>
      evaluate((title) => {
        const card = [
          ...document.querySelectorAll('#tracebot-panel [role="alert"]'),
        ].find((element) => element.textContent.includes(title))
        if (!card) return null
        return {
          text: card.textContent,
          retry: [...card.querySelectorAll('button')].some((button) =>
            button.textContent.includes('Tentar novamente'),
          ),
        }
      }, title)
    const clickRetry = (title) =>
      evaluate((title) => {
        const card = [
          ...document.querySelectorAll('#tracebot-panel [role="alert"]'),
        ].find((element) => element.textContent.includes(title))
        const button = [...(card?.querySelectorAll('button') ?? [])].find(
          (element) => element.textContent.includes('Tentar novamente'),
        )
        button?.click()
        return Boolean(button)
      }, title)

    await t.test(
      'CA6.2: o campo não aceita mais de 500 caracteres e pede para resumir a pergunta',
      async () => {
        await openEmptyPanel()
        await evaluate(() => document.querySelector('#agent-question').focus())
        // Digitação de verdade pelo navegador, que respeita o limite do campo.
        await cdp('Input.insertText', { text: 'a'.repeat(500) })
        await cdp('Input.insertText', { text: ' excedente' })

        assert.equal((await questionFieldValue()).length, 500)
        await waitFor(
          () =>
            evaluate(
              () =>
                document
                  .querySelector('#tracebot-panel')
                  ?.textContent.includes(
                    'Você chegou ao limite de 500 caracteres. Resuma a pergunta para continuar.',
                  ) ?? false,
            ),
          'aviso para resumir a pergunta',
        )

        await evaluate(() => {
          const field = document.querySelector('#agent-question')
          Object.getOwnPropertyDescriptor(
            HTMLTextAreaElement.prototype,
            'value',
          ).set.call(field, '')
          field.dispatchEvent(new Event('input', { bubbles: true }))
        })
      },
    )

    await t.test(
      'CA7.3 e CA7.4: a falha mostra o erro com "Tentar novamente", que reenvia a mesma pergunta',
      async () => {
        const question = 'O que é a R02?'
        const title = 'Não foi possível gerar a resposta'
        await openEmptyPanel()
        const requestsBefore = messageRequests

        agentFailure = {
          status: 502,
          code: 'AGENT_PROVIDER_ERROR',
          message: 'Não foi possível gerar uma resposta. Tente novamente.',
        }
        try {
          await ask(question)
          const card = await waitFor(
            () => requestErrorCard(title),
            'mensagem de erro da pergunta',
          )
          assert.equal(card.retry, true)
          assert.match(card.text, /Sua pergunta não foi descontada/)
        } finally {
          agentFailure = null
        }
        assert.equal(messageRequests, requestsBefore + 1)
        assert.equal(await questionFieldValue(), '')

        // CA7.4: o clique reenvia a pergunta sem que ela seja digitada de novo.
        assert.ok(await clickRetry(title))
        await waitForAnswer(2)
        await waitFor(
          async () => (await requestErrorCard(title)) === null,
          'mensagem de erro removida',
        )
        assert.equal(messageRequests, requestsBefore + 2)
        const conversation = await conversationText()
        assert.equal(conversation.split(question).length - 1, 1)
        assert.match(conversation, /R02/)
      },
    )

    await t.test(
      'CA7.2: sem resposta no prazo, o carregamento dá lugar ao aviso de tempo esgotado com "Tentar novamente"',
      async () => {
        const title = 'Sem resposta em 60 segundos'
        await openEmptyPanel()

        // O servidor responde como quando o prazo de 60 s acaba; o valor do
        // prazo do navegador é coberto em agent.test.js.
        agentFailure = {
          status: 504,
          code: 'AGENT_TIMEOUT',
          message: 'A resposta excedeu o tempo limite. Tente novamente.',
        }
        try {
          await ask('O que é a R01?')
          const card = await waitFor(
            () => requestErrorCard(title),
            'aviso de tempo esgotado',
          )
          assert.equal(card.retry, true)
          assert.match(card.text, /A pergunta será reenviada sem alterações/)
          assert.equal(
            await evaluate(() =>
              Boolean(
                document.querySelector(
                  '#tracebot-panel [aria-label="Gerando resposta"]',
                ),
              ),
            ),
            false,
          )
        } finally {
          agentFailure = null
        }

        assert.ok(await clickRetry(title))
        await waitForAnswer(2)
      },
    )

    await t.test(
      'o botão aparece nas telas do sistema e não no site público',
      async () => {
        for (const path of ['/', '/acesso']) {
          await open(path, '#conteudo-publico h1')
          assert.equal(await hasLauncher(), false, path)
        }

        for (const path of ['/dashboard?fonte=demo', '/compras', '/agent']) {
          await open(path, '#conteudo-principal')
          await waitFor(hasLauncher, `botão do TraceBot em ${path}`)
        }

        assert.equal(
          await evaluate(() => ({
            notFound: document
              .querySelector('main')
              .textContent.includes('404'),
            menuItem: [...document.querySelectorAll('nav a')].some((link) =>
              link.textContent.includes('Assistente de regras'),
            ),
          })).then(({ notFound, menuItem }) => notFound && !menuItem),
          true,
          '/agent mostra a página não encontrada e o menu não tem o assistente',
        )
      },
    )
  },
)
