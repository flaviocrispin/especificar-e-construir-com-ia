import { resolveMockResponse } from './mockApi.mjs'
import { EXPECTED_SIZE } from './screens.mjs'

const AGENT_SESSION_STORAGE_KEY = 'audittrace-agent-session'
const ACTOR_STORAGE_KEY = 'audittrace-demo-actor'
const DEMO_ACTOR_ID = 'USR-003'
const FIXED_SESSION_ID = '6f1c2a4e-1b2c-4d3e-8f4a-5b6c7d8e9f01'
const FIXED_TIME = new Date('2026-12-14T10:00:00-03:00')

/** Opções do contexto do navegador: as mesmas para todos os prints. */
function contextOptions() {
  return {
    viewport: { width: EXPECTED_SIZE.width, height: EXPECTED_SIZE.height },
    deviceScaleFactor: 1,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    reducedMotion: 'reduce',
  }
}

/**
 * Opções do Chromium. Rasterização por software, perfil de cor fixo e texto
 * sem subpixel: sem isso, a suavização de bordas e de letras varia entre
 * execuções (CA1.3).
 */
function launchOptions() {
  return {
    args: [
      '--disable-gpu',
      '--disable-gpu-rasterization',
      '--disable-partial-raster',
      '--force-color-profile=srgb',
      '--disable-lcd-text',
      '--font-render-hinting=none',
    ],
  }
}

/**
 * Valores iniciais do armazenamento do navegador: identidade demonstrativa e
 * estado do store do agent no formato do middleware `persist` do Zustand.
 */
function initialStorage({
  conversations = [],
  activeConversationId = null,
  remaining = null,
} = {}) {
  return {
    localStorage: { [ACTOR_STORAGE_KEY]: DEMO_ACTOR_ID },
    sessionStorage: {
      [AGENT_SESSION_STORAGE_KEY]: JSON.stringify({
        state: {
          sessionId: FIXED_SESSION_ID,
          conversations,
          activeConversationId,
          remaining,
        },
        version: 0,
      }),
    },
  }
}

function seedStorage({ localStorage: local, sessionStorage: session }) {
  for (const [key, value] of Object.entries(local)) {
    window.localStorage.setItem(key, value)
  }
  // Só na primeira carga: depois, o próprio app atualiza o sessionStorage.
  if (window.sessionStorage.getItem('capture-seeded')) return
  for (const [key, value] of Object.entries(session)) {
    window.sessionStorage.setItem(key, value)
  }
  window.sessionStorage.setItem('capture-seeded', '1')
}

// A rolagem suave do app (scrollIntoView com behavior: 'smooth') corre em
// paralelo ao print e o deixa diferente a cada execução. No navegador da
// captura, toda rolagem passa a ser instantânea; o código do app não muda.
function disableSmoothScroll() {
  const instant = (options) =>
    options && typeof options === 'object'
      ? { ...options, behavior: 'instant' }
      : options
  const scrollIntoView = Element.prototype.scrollIntoView
  Element.prototype.scrollIntoView = function (options) {
    return scrollIntoView.call(this, instant(options))
  }
  for (const name of ['scrollTo', 'scrollBy']) {
    const original = window[name]
    window[name] = function (...args) {
      return original.apply(this, [instant(args[0]), ...args.slice(1)])
    }
  }
}

// Só a API: um glob como **/api/** também pegaria módulos do Vite
// (por exemplo /src/shared/api/apiClient.js).
function isApiRequest(url) {
  return url.pathname.startsWith('/api/')
}

/** Requisição do navegador no formato que `resolveMockResponse` recebe. */
function toMockRequest({ method, url, postData }) {
  return {
    method,
    path: new URL(url).pathname,
    body: postData ? JSON.parse(postData) : undefined,
  }
}

/**
 * Abre /agent num contexto novo, com a API simulada por `resolveMockResponse`.
 * Requisições com `{ hold: true }` ficam pendentes até `release()`.
 *
 * @param {import('playwright').Browser} browser
 */
async function openAgentPage(
  browser,
  { baseUrl, scenario = 'default', storage = initialStorage() },
) {
  const context = await browser.newContext(contextOptions())
  const page = await context.newPage()
  const held = []
  const session = { context, page, scenario }

  await page.clock.install({ time: FIXED_TIME })
  await page.addInitScript(seedStorage, storage)
  await page.addInitScript(disableSmoothScroll)

  async function fulfill(route, response) {
    await route.fulfill({
      status: response.status,
      contentType: 'application/json',
      body: JSON.stringify(response.body ?? {}),
    })
  }

  await page.route(isApiRequest, async (route) => {
    const request = route.request()
    const mockRequest = toMockRequest({
      method: request.method(),
      url: request.url(),
      postData: request.postData(),
    })
    const response = resolveMockResponse(session.scenario, mockRequest)
    if (response.hold) {
      held.push({ route, mockRequest })
      return
    }
    await fulfill(route, response)
  })

  session.setScenario = (next) => {
    session.scenario = next
  }
  session.heldCount = () => held.length
  session.release = async (releaseScenario = 'default') => {
    for (const { route, mockRequest } of held.splice(0)) {
      await fulfill(route, resolveMockResponse(releaseScenario, mockRequest))
    }
  }

  await page.goto(new URL('/agent', baseUrl).href)
  await page.evaluate(() => document.fonts.ready)
  return session
}

const QUESTION_PLACEHOLDER = 'Escreva sua pergunta sobre as regras...'

/** Espera o assistente sair do "Preparando o assistente". */
async function waitUntilReady(page) {
  await page.getByPlaceholder(QUESTION_PLACEHOLDER).waitFor()
}

/** Digita a pergunta no campo e clica em Enviar. */
async function askQuestion(page, question) {
  await page.getByPlaceholder(QUESTION_PLACEHOLDER).fill(question)
  await page.getByRole('button', { name: 'Enviar' }).click()
}

/** Espera o contador de perguntas mostrar o valor indicado. */
async function waitForRemaining(page, remaining) {
  await page.getByText(`${remaining} de 30 perguntas restantes`).waitFor()
}

/**
 * Fixa a página no fim (ou no topo do `anchor`). Na tela real, a conversa
 * cresce a página em vez de rolar dentro do painel; fixar a posição deixa o
 * campo e os contadores visíveis e torna o print igual a cada execução.
 * As esperas usam o tempo real do Node (`waitForTimeout`), e não timers da
 * página, porque o relógio da página pode estar parado (estado 11).
 */
async function waitForStableLayout(page) {
  const readLayout = () =>
    page.evaluate(
      () => `${window.scrollY}:${document.scrollingElement.scrollHeight}`,
    )
  let previous = await readLayout()
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await page.waitForTimeout(100)
    const current = await readLayout()
    if (current === previous) return
    previous = current
  }
}

/**
 * Rolagem que põe o topo do elemento 16 px abaixo do cabeçalho fixo, em pixel
 * inteiro: uma rolagem fracionária muda a suavização do texto.
 */
function anchorScrollTop({ elementTop, scrollY, headerHeight }) {
  return Math.round(elementTop + scrollY - headerHeight - 16)
}

async function settleScroll(page, anchor) {
  // Espera o app terminar a própria rolagem depois de renderizar.
  await waitForStableLayout(page)
  if (anchor) {
    const measures = await anchor.evaluate((element) => ({
      elementTop: element.getBoundingClientRect().top,
      scrollY: window.scrollY,
      headerHeight:
        document.querySelector('header')?.getBoundingClientRect().height ?? 0,
    }))
    await page.evaluate(
      (top) => window.scrollTo({ top, behavior: 'instant' }),
      anchorScrollTop(measures),
    )
    return
  }
  await page.evaluate(() =>
    window.scrollTo({
      top: document.scrollingElement.scrollHeight,
      behavior: 'instant',
    }),
  )
}

/**
 * Print da área visível, sem animações nem cursor. Sem `anchor`, a página
 * fica no fim; com `anchor` (um locator), o elemento fica no topo.
 */
async function screenshot(page, { anchor } = {}) {
  await page.evaluate(() => document.fonts.ready)
  await settleScroll(page, anchor)
  await waitForStableLayout(page)
  return page.screenshot({ animations: 'disabled', caret: 'hide' })
}

// Mesmo com launchOptions, cerca de 1 print em 70 sai com ruído de
// suavização (centenas de pixels espalhados). Cada estado é capturado até
// duas tentativas concordarem; assim, rodar de novo não muda os PNGs (CA1.3).
const MAX_ATTEMPTS = 3

/**
 * @param {{ file: string, capture: (env: object) => Promise<Buffer> }} state
 * @param {object} env
 */
async function captureStable(state, env) {
  const attempts = []
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const png = await state.capture(env)
    if (attempts.some((previous) => previous.equals(png))) return png
    attempts.push(png)
  }
  throw new Error(
    `print instável: ${state.file} saiu diferente em ${MAX_ATTEMPTS} tentativas`,
  )
}

export {
  AGENT_SESSION_STORAGE_KEY,
  anchorScrollTop,
  askQuestion,
  captureStable,
  contextOptions,
  disableSmoothScroll,
  FIXED_SESSION_ID,
  FIXED_TIME,
  initialStorage,
  isApiRequest,
  launchOptions,
  openAgentPage,
  screenshot,
  seedStorage,
  toMockRequest,
  waitForRemaining,
  waitForStableLayout,
  waitUntilReady,
}
