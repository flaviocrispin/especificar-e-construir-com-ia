import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import {
  AGENT_SESSION_STORAGE_KEY,
  anchorScrollTop,
  captureStable,
  contextOptions,
  disableSmoothScroll,
  FIXED_SESSION_ID,
  initialStorage,
  isApiRequest,
  launchOptions,
  seedStorage,
  toMockRequest,
  waitForStableLayout,
} from '../lib/session.mjs'

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

test('contextOptions fixa tela, escala, idioma, fuso e movimento', () => {
  assert.deepEqual(contextOptions(), {
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    reducedMotion: 'reduce',
  })
})

test('a chave do sessionStorage é a mesma do store do agent', async () => {
  const storeSource = await readFile(
    new URL(
      '../../../../../auditTrace/src/frontend/src/features/agent/storeFactory.js',
      import.meta.url,
    ),
    'utf8',
  )
  assert.match(storeSource, new RegExp(`'${AGENT_SESSION_STORAGE_KEY}'`))
})

test('initialStorage escolhe a identidade USR-003 e uma sessão vazia', () => {
  const storage = initialStorage()

  assert.deepEqual(storage.localStorage, {
    'audittrace-demo-actor': 'USR-003',
  })
  const persisted = JSON.parse(
    storage.sessionStorage[AGENT_SESSION_STORAGE_KEY],
  )
  assert.equal(persisted.version, 0)
  assert.deepEqual(persisted.state, {
    sessionId: FIXED_SESSION_ID,
    conversations: [],
    activeConversationId: null,
    remaining: null,
  })
  assert.match(FIXED_SESSION_ID, UUID_V4)
})

test('initialStorage carrega conversas e cota informadas', () => {
  const conversation = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'O que é R01?',
    messages: [],
    questionCount: 0,
    createdAt: '2026-12-14T13:00:00.000Z',
    updatedAt: '2026-12-14T13:00:00.000Z',
  }
  const storage = initialStorage({
    conversations: [conversation],
    activeConversationId: conversation.id,
    remaining: 0,
  })
  const { state } = JSON.parse(
    storage.sessionStorage[AGENT_SESSION_STORAGE_KEY],
  )

  assert.deepEqual(state.conversations, [conversation])
  assert.equal(state.activeConversationId, conversation.id)
  assert.equal(state.remaining, 0)
})

test('session.mjs não importa o Playwright', async () => {
  const source = await readFile(
    new URL('../lib/session.mjs', import.meta.url),
    'utf8',
  )
  assert.doesNotMatch(source, /from ['"]playwright|require\(['"]playwright/)
})

test('launchOptions fixa rasterização, cor e suavização do texto', () => {
  assert.deepEqual(launchOptions(), {
    args: [
      '--disable-gpu',
      '--disable-gpu-rasterization',
      '--disable-partial-raster',
      '--force-color-profile=srgb',
      '--disable-lcd-text',
      '--font-render-hinting=none',
    ],
  })
})

test('isApiRequest pega só a API, não os módulos do Vite', () => {
  const at = (path) => new URL(path, 'http://localhost:5173')

  assert.equal(isApiRequest(at('/api/health')), true)
  assert.equal(isApiRequest(at('/api/agent/messages')), true)
  assert.equal(isApiRequest(at('/src/shared/api/apiClient.js')), false)
  assert.equal(isApiRequest(at('/agent')), false)
})

test('toMockRequest traduz a requisição para o formato do mockApi', () => {
  assert.deepEqual(
    toMockRequest({
      method: 'POST',
      url: 'http://localhost:5173/api/agent/messages?x=1',
      postData: '{"question":"O que é R01?"}',
    }),
    {
      method: 'POST',
      path: '/api/agent/messages',
      body: { question: 'O que é R01?' },
    },
  )
  assert.deepEqual(
    toMockRequest({
      method: 'GET',
      url: 'http://localhost:5173/api/health',
      postData: null,
    }),
    { method: 'GET', path: '/api/health', body: undefined },
  )
})

test('anchorScrollTop põe o elemento logo abaixo do cabeçalho, em pixel inteiro', () => {
  assert.equal(
    anchorScrollTop({ elementTop: 300.4, scrollY: 100, headerHeight: 64 }),
    320,
  )
  assert.equal(
    anchorScrollTop({ elementTop: 80.6, scrollY: 0, headerHeight: 64 }),
    1,
  )
})

function fakeStorage(entries = {}) {
  const map = new Map(Object.entries(entries))
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    entries: () => Object.fromEntries(map),
  }
}

async function withGlobals(globals, run) {
  const previous = {}
  for (const name of Object.keys(globals)) {
    previous[name] = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, {
      value: globals[name],
      configurable: true,
      writable: true,
    })
  }
  try {
    return await run()
  } finally {
    for (const [name, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else delete globalThis[name]
    }
  }
}

test('seedStorage grava a sessão só na primeira carga', async () => {
  const window = {
    localStorage: fakeStorage(),
    sessionStorage: fakeStorage(),
  }
  const storage = initialStorage({ remaining: 12 })

  await withGlobals({ window }, () => {
    seedStorage(storage)
    window.sessionStorage.setItem(AGENT_SESSION_STORAGE_KEY, 'estado do app')
    seedStorage(storage)
  })

  assert.deepEqual(window.localStorage.entries(), storage.localStorage)
  assert.equal(
    window.sessionStorage.getItem(AGENT_SESSION_STORAGE_KEY),
    'estado do app',
  )
  assert.equal(window.sessionStorage.getItem('capture-seeded'), '1')
})

test('disableSmoothScroll troca a rolagem suave pela instantânea', async () => {
  const calls = []
  class Element {
    scrollIntoView(options) {
      calls.push(['scrollIntoView', options])
    }
  }
  const window = {
    scrollTo: (...args) => calls.push(['scrollTo', ...args]),
    scrollBy: (...args) => calls.push(['scrollBy', ...args]),
  }

  await withGlobals({ Element, window }, () => {
    disableSmoothScroll()
    new Element().scrollIntoView({ behavior: 'smooth', block: 'end' })
    new Element().scrollIntoView(false)
    window.scrollTo({ top: 10, behavior: 'smooth' })
    window.scrollTo(0, 20)
    window.scrollBy({ top: 5 })
  })

  assert.deepEqual(calls, [
    ['scrollIntoView', { behavior: 'instant', block: 'end' }],
    ['scrollIntoView', false],
    ['scrollTo', { top: 10, behavior: 'instant' }],
    ['scrollTo', 0, 20],
    ['scrollBy', { top: 5, behavior: 'instant' }],
  ])
})

function fakePage(layouts) {
  const page = { reads: 0, waits: 0 }
  page.evaluate = async () =>
    layouts[Math.min(page.reads++, layouts.length - 1)]
  page.waitForTimeout = async () => {
    page.waits += 1
  }
  return page
}

test('waitForStableLayout para quando duas leituras seguidas coincidem', async () => {
  const page = fakePage(['0:900', '200:1400', '400:1400', '400:1400'])

  await waitForStableLayout(page)

  assert.equal(page.reads, 4)
  assert.equal(page.waits, 3)
})

test('waitForStableLayout desiste após 20 esperas sem estabilizar', async () => {
  const page = fakePage(Array.from({ length: 30 }, (_, i) => `${i}:900`))

  await waitForStableLayout(page)

  assert.equal(page.waits, 20)
})

test('captureStable devolve o print quando duas tentativas coincidem', async () => {
  const shots = [Buffer.from('a'), Buffer.from('b'), Buffer.from('a')]
  let calls = 0
  const state = { file: 'x.png', capture: async () => shots[calls++] }

  const png = await captureStable(state, {})

  assert.equal(png.toString(), 'a')
  assert.equal(calls, 3)
})

test('captureStable para na segunda tentativa quando ela já coincide', async () => {
  let calls = 0
  const state = {
    file: 'x.png',
    capture: async () => {
      calls += 1
      return Buffer.from('igual')
    },
  }

  await captureStable(state, {})

  assert.equal(calls, 2)
})

test('captureStable falha quando as três tentativas divergem', async () => {
  let calls = 0
  const state = {
    file: '05-erro.png',
    capture: async () => Buffer.from(String(calls++)),
  }

  await assert.rejects(
    captureStable(state, {}),
    /print instável: 05-erro\.png saiu diferente em 3 tentativas/,
  )
})

test('captureStable repassa o ambiente para a captura', async () => {
  const env = { browser: {}, baseUrl: 'http://localhost:5173' }
  const seen = []
  const state = {
    file: 'x.png',
    capture: async (received) => {
      seen.push(received)
      return Buffer.from('igual')
    },
  }

  await captureStable(state, env)

  assert.ok(seen.every((received) => received === env))
})
