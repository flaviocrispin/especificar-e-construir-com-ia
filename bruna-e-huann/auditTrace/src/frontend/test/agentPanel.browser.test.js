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
    timeout: 90_000,
  },
  async (t) => {
    const profile = await mkdtemp(join(tmpdir(), 'audittrace-agent-panel-'))
    const cdp = await connectBrowser(t, profile)
    t.after(async () => {
      await rm(profile, { recursive: true, force: true, maxRetries: 5 })
    })

    const api = createApp({ demo: true })
    // Todas as requisições passam pelo Vite: módulos e chamadas à API.
    const seenUrls = []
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
