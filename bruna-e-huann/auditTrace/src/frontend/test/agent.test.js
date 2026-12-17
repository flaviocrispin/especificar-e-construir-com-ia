import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, afterEach, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { createServer } from 'vite'
import { create } from 'zustand'

const frontendRoot = new URL('..', import.meta.url).pathname.replace(
  /^\/([A-Z]:)/,
  '$1',
)
const originalFetch = globalThis.fetch
const originalLocation = globalThis.location
const originalSessionStorageDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  'sessionStorage',
)
const originalAbortSignalTimeout = AbortSignal.timeout
const previousApiBaseUrl = process.env.VITE_API_BASE_URL

class MemoryStorage {
  #values = new Map()

  getItem(key) {
    return this.#values.get(key) ?? null
  }

  setItem(key, value) {
    this.#values.set(key, String(value))
  }

  removeItem(key) {
    this.#values.delete(key)
  }

  clear() {
    this.#values.clear()
  }
}

const sessionStorage = new MemoryStorage()
const localStorage = new MemoryStorage()
const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  'localStorage',
)
let vite
let agentApi
let agentClientId
let quotaPresentation
let AgentLauncher
let navigation
let AppRoutes
let agentStore
let agentStoreFactory
let identityStore
let demoActors
let AgentMessage
let getInternalDestination

before(async () => {
  process.env.VITE_API_BASE_URL = '/api'
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: sessionStorage,
  })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: localStorage,
  })
  globalThis.location = { origin: 'http://localhost:5173' }

  vite = await createServer({
    root: frontendRoot,
    configFile: `${frontendRoot}/vite.config.js`,
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  })
  agentApi = await vite.ssrLoadModule(
    '/src/features/agent/services/agentApi.js',
  )
  agentClientId = await vite.ssrLoadModule(
    '/src/features/agent/services/agentClientId.js',
  )
  quotaPresentation = await vite.ssrLoadModule(
    '/src/features/agent/quotaPresentation.js',
  )
  ;({ AgentLauncher } = await vite.ssrLoadModule(
    '/src/features/agent/components/AgentLauncher.jsx',
  ))
  navigation = await vite.ssrLoadModule('/src/app/layouts/navigation.js')
  ;({ AppRoutes } = await vite.ssrLoadModule('/src/app/App.jsx'))
  agentStoreFactory = await vite.ssrLoadModule(
    '/src/features/agent/storeFactory.js',
  )
  ;({ AgentMessage, getInternalDestination } = await vite.ssrLoadModule(
    '/src/features/agent/components/AgentMessage.jsx',
  ))
  ;({ useAgentStore: agentStore } = await vite.ssrLoadModule(
    '/src/features/agent/index.js',
  ))
  ;({ useIdentityStore: identityStore } = await vite.ssrLoadModule(
    '/src/shared/stores/identityStore.js',
  ))
  ;({ demoActors } = await vite.ssrLoadModule(
    '/src/shared/mocks/demoActors.js',
  ))
})

after(async () => {
  await vite?.close()
  globalThis.fetch = originalFetch
  globalThis.AbortSignal.timeout = originalAbortSignalTimeout
  if (originalLocation === undefined) {
    delete globalThis.location
  } else {
    globalThis.location = originalLocation
  }
  if (originalSessionStorageDescriptor) {
    Object.defineProperty(
      globalThis,
      'sessionStorage',
      originalSessionStorageDescriptor,
    )
  } else {
    delete globalThis.sessionStorage
  }
  if (originalLocalStorageDescriptor) {
    Object.defineProperty(
      globalThis,
      'localStorage',
      originalLocalStorageDescriptor,
    )
  } else {
    delete globalThis.localStorage
  }
  if (previousApiBaseUrl === undefined) {
    delete process.env.VITE_API_BASE_URL
  } else {
    process.env.VITE_API_BASE_URL = previousApiBaseUrl
  }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  globalThis.AbortSignal.timeout = originalAbortSignalTimeout
  sessionStorage.clear()
  localStorage.clear()
  agentStore?.getState().resetSession()
})

test('agent client ID is created once in localStorage and reused', () => {
  const storage = new MemoryStorage()
  const createdIds = []
  const createId = () => {
    const id = `0b8c2f1e-4d3a-4c5b-9e7f-00000000000${createdIds.length}`
    createdIds.push(id)
    return id
  }

  const first = agentClientId.getAgentClientId({ storage, createId })
  const second = agentClientId.getAgentClientId({ storage, createId })

  assert.equal(first, createdIds[0])
  assert.equal(second, first)
  assert.equal(createdIds.length, 1)
  assert.equal(storage.getItem(agentClientId.AGENT_CLIENT_STORAGE_KEY), first)
  assert.equal(
    agentClientId.AGENT_CLIENT_STORAGE_KEY,
    'audittrace-agent-client',
  )

  // Um valor adulterado é trocado por um código novo, sem dado pessoal.
  storage.setItem(agentClientId.AGENT_CLIENT_STORAGE_KEY, 'ana@example.com')
  const replaced = agentClientId.getAgentClientId({ storage, createId })
  assert.equal(replaced, createdIds[1])
  assert.equal(
    storage.getItem(agentClientId.AGENT_CLIENT_STORAGE_KEY),
    replaced,
  )
})

test('agent API sends the client header, JSON request and a 60-second timeout', async () => {
  const serverResponse = {
    answer: 'Use the approved process.',
    sources: [
      {
        id: 'R01',
        title: 'Policy guide',
        route: '/politicas-e-padroes',
        excerpt: 'A purchase change invalidates its approval.',
      },
    ],
    coverage: 'full',
    remaining: 124,
    resetsAt: '2026-12-23T12:00:00.000Z',
    suggestedRoute: '/compras',
  }
  const timeoutValues = []
  const requests = []
  globalThis.AbortSignal.timeout = (milliseconds) => {
    timeoutValues.push(milliseconds)
    return originalAbortSignalTimeout(milliseconds)
  }
  globalThis.fetch = async (url, options) => {
    requests.push({ url: new URL(url), options })
    return Response.json({ data: serverResponse })
  }

  const request = {
    conversationId: 'conversation-1',
    question: 'What is the approved process?',
    history: [],
    clientId: 'client-123',
  }
  const response = await agentApi.sendAgentMessage(request)

  assert.deepEqual(response, serverResponse)
  assert.equal(requests[0].url.pathname, '/api/agent/messages')
  assert.equal(requests[0].options.method, 'POST')
  assert.equal(
    requests[0].options.headers.get('x-agent-client'),
    request.clientId,
  )
  assert.equal(requests[0].options.headers.has('x-agent-session'), false)
  assert.deepEqual(JSON.parse(requests[0].options.body), {
    conversationId: request.conversationId,
    question: request.question,
    history: request.history,
  })
  assert.deepEqual(timeoutValues, [60_000])
  assert.equal(response.suggestedRoute, '/compras')

  // Sem clientId explícito, usa o código guardado no navegador.
  await agentApi.sendAgentMessage({
    conversationId: 'conversation-1',
    question: 'Again',
    history: [],
  })
  assert.equal(
    requests[1].options.headers.get('x-agent-client'),
    localStorage.getItem('audittrace-agent-client'),
  )
})

test('agent API rejects malformed responses and a missing client ID', async () => {
  const validRequest = {
    conversationId: 'conversation-1',
    question: 'Question',
    history: [],
    clientId: 'client-123',
  }
  globalThis.fetch = async () =>
    Response.json({
      data: {
        answer: 'An answer without valid metadata.',
        sources: [
          {
            id: 'R01',
            title: 'Policy guide',
            route: '/politicas-e-padroes',
            excerpt: 'Excerpt',
          },
        ],
        coverage: 'unsupported',
        remaining: 24,
        resetsAt: null,
      },
    })
  await assert.rejects(agentApi.sendAgentMessage(validRequest), {
    code: 'UNEXPECTED_RESPONSE',
  })

  globalThis.fetch = async () =>
    Response.json({
      data: {
        answer: 'Refusal',
        sources: [],
        coverage: 'none',
        remaining: 149,
        resetsAt: null,
        suggestedRoute: 'https://outside.example',
      },
    })
  await assert.rejects(agentApi.sendAgentMessage(validRequest), {
    code: 'UNEXPECTED_RESPONSE',
  })

  globalThis.fetch = async () =>
    Response.json({
      data: {
        answer: 'Refusal',
        sources: [],
        coverage: 'none',
        remaining: 149,
        resetsAt: 'next week',
      },
    })
  await assert.rejects(agentApi.sendAgentMessage(validRequest), {
    code: 'UNEXPECTED_RESPONSE',
  })

  await assert.rejects(
    agentApi.sendAgentMessage({ ...validRequest, clientId: '' }),
    { code: 'VALIDATION_ERROR' },
  )
})

test('agent quota API returns limit, remaining and resetsAt', async () => {
  const quota = {
    limit: 150,
    remaining: 138,
    resetsAt: '2026-12-21T09:30:00.000Z',
  }
  let requestUrl
  let requestOptions
  globalThis.fetch = async (url, options) => {
    requestUrl = new URL(url)
    requestOptions = options
    return Response.json({ data: quota })
  }

  assert.deepEqual(
    await agentApi.getAgentQuota({ clientId: 'client-quota' }),
    quota,
  )
  assert.equal(requestUrl.pathname, '/api/agent/quota')
  assert.equal(requestOptions.method, 'GET')
  assert.equal(requestOptions.headers.get('x-agent-client'), 'client-quota')

  for (const invalid of [
    { limit: 150, remaining: 151, resetsAt: null },
    { limit: 0, remaining: 0, resetsAt: null },
    { limit: 150, remaining: 150, resetsAt: 'soon' },
  ]) {
    globalThis.fetch = async () => Response.json({ data: invalid })
    await assert.rejects(agentApi.getAgentQuota({ clientId: 'client-quota' }), {
      code: 'UNEXPECTED_RESPONSE',
    })
  }
})

test('agent health API returns the server health payload', async () => {
  const health = {
    provider: 'fake',
    documentCount: 5,
    globalLimitReached: false,
  }
  globalThis.fetch = async (url) => {
    assert.equal(new URL(url).pathname, '/api/agent/health')
    return Response.json({ data: health })
  }

  assert.deepEqual(await agentApi.getAgentHealth(), health)
})

test('agent message renders markdown without raw HTML and restricts links to internal routes', () => {
  const markup = renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: ['/agent'] },
      createElement(AgentMessage, {
        message: {
          id: 'answer-1',
          role: 'assistant',
          content:
            'Resposta **fundamentada**.\n\n<script>alert(1)</script>\n<img src=x onerror=alert(1)>\n\n[Políticas](/politicas-e-padroes) · [Externo](https://outside.example) · [Perigoso](javascript:alert%281%29)',
          sources: [
            {
              id: 'R01',
              title: 'Revalidação de compras alteradas',
              route: '/politicas-e-padroes',
              excerpt: 'A edição invalida a aprovação vigente.',
            },
            {
              id: 'R02',
              title: 'Segregação de funções',
              route: '/politicas-e-padroes',
              excerpt: 'A autoaprovação é bloqueada.',
            },
          ],
          coverage: 'full',
        },
        isLatestResponse: true,
      }),
    ),
  )

  assert.match(markup, /<strong class="font-semibold">fundamentada<\/strong>/)
  assert.doesNotMatch(markup, /<script>/)
  assert.doesNotMatch(markup, /<img\b|<[^>]+\bonerror=/i)
  assert.match(markup, /href="\/politicas-e-padroes"/)
  assert.doesNotMatch(markup, /href="https:\/\/outside\.example"/)
  assert.doesNotMatch(markup, /href="javascript:/i)
  assert.equal((markup.match(/<details open=""/g) ?? []).length, 1)
  assert.equal(
    getInternalDestination('/compras?fonte=api'),
    '/compras?fonte=api',
  )
  assert.equal(getInternalDestination('https://outside.example'), null)
  assert.equal(getInternalDestination('//outside.example'), null)
})

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const RESETS_AT = '2026-12-23T12:00:00.000Z'

function createTestIdentityStore() {
  return create((set) => ({
    selectedActorId: 'actor-a',
    selectActor: (selectedActorId) => set({ selectedActorId }),
  }))
}

test('agent store keeps a single conversation and the server quota in sessionStorage', () => {
  const storage = new MemoryStorage()
  const useTestAgentStore = agentStoreFactory.createAgentStore({
    identityStore: createTestIdentityStore(),
    storage,
  })
  const initial = useTestAgentStore.getState()
  assert.match(initial.conversation.id, UUID_PATTERN)
  assert.deepEqual(initial.conversation.messages, [])
  assert.equal(initial.remaining, null)
  assert.equal(initial.resetsAt, null)
  assert.equal('conversations' in initial, false)
  assert.equal('createConversation' in initial, false)

  initial.addMessage({ role: 'user', content: 'O que é R02?' })
  useTestAgentStore
    .getState()
    .addMessage({ role: 'assistant', content: 'Segregação de funções.' })
  useTestAgentStore
    .getState()
    .setQuotaFromServer({ remaining: 149, resetsAt: RESETS_AT })

  const state = useTestAgentStore.getState()
  assert.equal(state.conversation.questionCount, 1)
  assert.deepEqual(state.getHistory(), [
    { role: 'user', content: 'O que é R02?' },
    { role: 'assistant', content: 'Segregação de funções.' },
  ])
  assert.throws(
    () => state.setQuotaFromServer({ remaining: -1, resetsAt: null }),
    TypeError,
  )
  assert.throws(
    () => state.setQuotaFromServer({ remaining: 3, resetsAt: 'next week' }),
    TypeError,
  )

  // Estado de interface: abrir, minimizar e atividade não são persistidos.
  state.open()
  useTestAgentStore.getState().setActivity('loading')
  assert.equal(useTestAgentStore.getState().isOpen, true)
  useTestAgentStore.getState().minimize()
  assert.equal(useTestAgentStore.getState().isOpen, false)
  assert.equal(useTestAgentStore.getState().activity, 'loading')
  assert.throws(
    () => useTestAgentStore.getState().setActivity('busy'),
    TypeError,
  )

  const persisted = JSON.parse(
    storage.getItem(agentStoreFactory.AGENT_CONVERSATION_STORAGE_KEY),
  ).state
  assert.deepEqual(Object.keys(persisted).sort(), [
    'conversation',
    'remaining',
    'resetsAt',
  ])
  assert.equal(persisted.conversation.messages.length, 2)

  const rehydrated = agentStoreFactory.createAgentStore({
    identityStore: createTestIdentityStore(),
    storage,
  })
  assert.equal(rehydrated.getState().conversation.id, state.conversation.id)
  assert.equal(rehydrated.getState().remaining, 149)
  assert.equal(rehydrated.getState().resetsAt, RESETS_AT)
  assert.equal(rehydrated.getState().isOpen, false)
})

test('resetSession clears the conversation, creates a new conversation ID and keeps the client ID', () => {
  const clientId = agentClientId.getAgentClientId()
  const useTestAgentStore = agentStoreFactory.createAgentStore({
    identityStore: createTestIdentityStore(),
    storage: new MemoryStorage(),
  })
  const before = useTestAgentStore.getState()
  before.addMessage({ role: 'user', content: 'Conversa antiga' })
  before.setQuotaFromServer({ remaining: 140, resetsAt: RESETS_AT })
  before.open()
  useTestAgentStore.getState().setActivity('unread')

  useTestAgentStore.getState().resetSession()

  const after = useTestAgentStore.getState()
  assert.notEqual(after.conversation.id, before.conversation.id)
  assert.deepEqual(after.conversation.messages, [])
  assert.deepEqual(after.getHistory(), [])
  // A cota é da semana do navegador: reiniciar não devolve perguntas.
  assert.equal(after.remaining, 140)
  assert.equal(after.resetsAt, RESETS_AT)
  assert.equal(after.isOpen, true)
  assert.equal(after.activity, 'idle')
  assert.equal(agentClientId.getAgentClientId(), clientId)
})

test('agent store clears the conversation when the identity changes and keeps the client ID', () => {
  const clientId = agentClientId.getAgentClientId()
  const actorIds = demoActors.map(({ id }) => id)
  const currentActorId = identityStore.getState().selectedActorId
  const nextActorId = actorIds.find((id) => id !== currentActorId)
  agentStore.getState().resetSession()
  agentStore
    .getState()
    .addMessage({ role: 'user', content: 'Identity-bound conversation' })
  agentStore
    .getState()
    .setQuotaFromServer({ remaining: 12, resetsAt: RESETS_AT })
  const oldConversationId = agentStore.getState().conversation.id

  identityStore.getState().selectActor(nextActorId)

  assert.notEqual(agentStore.getState().conversation.id, oldConversationId)
  assert.deepEqual(agentStore.getState().conversation.messages, [])
  assert.equal(agentStore.getState().remaining, 12)
  assert.equal(agentClientId.getAgentClientId(), clientId)

  identityStore.getState().selectActor(currentActorId)
})

const QUOTA_NOW = new Date('2026-12-18T12:00:00.000Z')

test('quota counter shows remaining, limit and renewal in days', () => {
  const { formatQuotaCounter } = quotaPresentation

  assert.equal(
    formatQuotaCounter({
      remaining: 138,
      limit: 150,
      resetsAt: '2026-12-23T12:00:00.000Z',
      now: QUOTA_NOW,
    }),
    '138 de 150 perguntas restantes nesta semana · renova em 5 dias',
  )
  // Uma fração de dia conta como um dia inteiro, no singular.
  assert.equal(
    formatQuotaCounter({
      remaining: 3,
      limit: 150,
      resetsAt: '2026-12-18T20:00:00.000Z',
      now: QUOTA_NOW,
    }),
    '3 de 150 perguntas restantes nesta semana · renova em 1 dia',
  )
})

test('quota counter before the first question shows 150 of 150 without renewal', () => {
  const { formatQuotaCounter } = quotaPresentation

  assert.equal(
    formatQuotaCounter({
      remaining: 150,
      limit: 150,
      resetsAt: null,
      now: QUOTA_NOW,
    }),
    '150 de 150 perguntas restantes nesta semana',
  )
  // Antes de a cota chegar do servidor, o número fica em aberto.
  assert.equal(
    formatQuotaCounter({ remaining: null, limit: 150, resetsAt: null }),
    '— de 150 perguntas restantes nesta semana',
  )
  assert.equal(quotaPresentation.DEFAULT_WEEKLY_LIMIT, 150)
})

test('weekly limit notice includes the renewal and the counter warns at 15 or fewer', () => {
  const { formatWeeklyLimitNotice, isQuotaWarning, QUOTA_WARNING_THRESHOLD } =
    quotaPresentation

  assert.equal(
    formatWeeklyLimitNotice({
      limit: 150,
      resetsAt: '2026-12-21T09:00:00.000Z',
      now: QUOTA_NOW,
    }),
    'Limite semanal de 150 perguntas atingido. Renova em 3 dias.',
  )
  assert.equal(
    formatWeeklyLimitNotice({ limit: 150, resetsAt: null, now: QUOTA_NOW }),
    'Limite semanal de 150 perguntas atingido.',
  )

  assert.equal(QUOTA_WARNING_THRESHOLD, 15)
  assert.equal(isQuotaWarning(16), false)
  assert.equal(isQuotaWarning(15), true)
  assert.equal(isQuotaWarning(0), true)
  assert.equal(isQuotaWarning(null), false)
})

test('agent launcher renders the Trace button with the tooltip and no panel before the first click', async () => {
  const html = renderToStaticMarkup(createElement(AgentLauncher))

  assert.match(html, /<button[^>]*aria-label="Abrir TraceBot"/)
  assert.match(html, /aria-expanded="false"/)
  assert.match(html, /<img[^>]*trace/i)
  assert.match(html, /role="tooltip"[^>]*>Assistente de regras</)
  assert.doesNotMatch(html, /role="dialog"/)
  assert.doesNotMatch(html, /TraceBot<\/h2>/)

  // O painel e o cliente da API só chegam por import() dinâmico (CA10.9).
  const source = await readFile(
    `${frontendRoot}/src/features/agent/components/AgentLauncher.jsx`,
    'utf8',
  )
  const staticImports = source.match(/^import .*$/gm).join('\n')
  assert.doesNotMatch(staticImports, /AgentPanel|agentApi|services\//)
  assert.match(source, /lazy\(\s*\(\)\s*=>\s*import\('\.\/AgentPanel\.jsx'\)/)
})

test('navigation has no agent item and /agent falls to the not found page', () => {
  const routes = navigation.navigationGroups.flatMap(({ items }) =>
    items.map(({ to }) => to),
  )
  assert.equal(routes.includes('/agent'), false)
  assert.equal(
    navigation.navigationGroups
      .flatMap(({ items }) => items)
      .some(({ label }) => label === 'Assistente de regras'),
    false,
  )
  assert.equal(navigation.getRouteInfo('/agent').label, 'Página não encontrada')

  const html = renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: ['/agent'] },
      createElement(AppRoutes),
    ),
  )
  assert.match(html, />404</)
  assert.doesNotMatch(html, /Carregando Assistente de regras/)
})

test('agent panel header shows TraceBot, the Trace avatar, Minimizar and Reiniciar sessão without session badges', async () => {
  const { default: AgentPanel } = await vite.ssrLoadModule(
    '/src/features/agent/components/AgentPanel.jsx',
  )
  agentStore.getState().open()
  const html = renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(AgentPanel, { id: 'tracebot-panel' }),
    ),
  )
  agentStore.getState().minimize()

  assert.match(html, /role="dialog"[^>]*aria-modal="false"/)
  const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? ''
  assert.match(header, /<img[^>]*trace/i)
  assert.match(header, /<h2[^>]*>TraceBot<\/h2>/)
  assert.match(header, />Assistente de regras</)
  assert.match(header, /aria-label="Minimizar"/)
  assert.match(header, /aria-label="Reiniciar sessão"/)
  assert.doesNotMatch(html, /Somente leitura|somente leitura/)
  assert.doesNotMatch(html, />Sessão</)
  assert.doesNotMatch(html, /aria-label="Fechar"|Nova conversa|Conversas/)

  // Uma conversa só, com o contador semanal e o aviso de dados pessoais.
  // Antes de a API responder, o painel mostra a preparação (T36).
  assert.match(html, /Preparando o assistente/)
  assert.match(html, /— de 150 perguntas restantes nesta semana/)
  assert.match(html, /500 caracteres restantes/)
  assert.match(html, /Não digite dados pessoais/)
})

// T50 — avisos de modo básico e de serviço externo (Fase 10)

const BASIC_NOTICE = 'Resposta montada direto da base de regras, sem IA.'

function renderAssistantMessage(message) {
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(AgentMessage, {
        message: {
          id: 'answer-mode',
          role: 'assistant',
          content: 'Revalidação de compras alteradas (R01).',
          sources: [
            {
              id: 'R01',
              title: 'Revalidação de compras alteradas',
              route: '/politicas-e-padroes',
              excerpt: 'A edição invalida a aprovação vigente.',
            },
          ],
          coverage: 'full',
          ...message,
        },
        isLatestResponse: true,
      }),
    ),
  )
}

test('agent API keeps the answer mode and rejects an unknown mode', async () => {
  const serverResponse = {
    answer: 'Revalidação de compras alteradas (R01).',
    sources: [],
    coverage: 'none',
    remaining: 149,
    resetsAt: RESETS_AT,
    mode: 'basic',
  }
  const request = {
    conversationId: 'conversation-1',
    question: 'O que é R01?',
    history: [],
    clientId: 'client-123',
  }

  globalThis.fetch = async () => Response.json({ data: serverResponse })
  const response = await agentApi.sendAgentMessage(request)
  assert.equal(response.mode, 'basic')

  globalThis.fetch = async () =>
    Response.json({ data: { ...serverResponse, mode: 'turbo' } })
  await assert.rejects(agentApi.sendAgentMessage(request))
})

test('agent store keeps the answer mode in the conversation and in sessionStorage', () => {
  const storage = new MemoryStorage()
  const useTestAgentStore = agentStoreFactory.createAgentStore({
    identityStore: createTestIdentityStore(),
    storage,
  })

  useTestAgentStore.getState().addMessage({
    role: 'assistant',
    content: 'Resposta em modo básico.',
    coverage: 'full',
    mode: 'basic',
  })
  useTestAgentStore.getState().addMessage({
    role: 'assistant',
    content: 'Modo desconhecido.',
    coverage: 'full',
    mode: 'turbo',
  })

  const [basic, unknown] = useTestAgentStore.getState().conversation.messages
  assert.equal(basic.mode, 'basic')
  assert.equal('mode' in unknown, false)

  const rehydrated = agentStoreFactory.createAgentStore({
    identityStore: createTestIdentityStore(),
    storage,
  })
  assert.equal(rehydrated.getState().conversation.messages[0].mode, 'basic')
})

test('a basic-mode answer with content shows the notice without AI', () => {
  assert.ok(renderAssistantMessage({ mode: 'basic' }).includes(BASIC_NOTICE))
  assert.equal(
    renderAssistantMessage({ mode: 'basic', coverage: 'partial' }).includes(
      BASIC_NOTICE,
    ),
    true,
  )
  assert.equal(
    renderAssistantMessage({ mode: 'ai' }).includes(BASIC_NOTICE),
    false,
  )
})

test('a basic-mode refusal does not show the notice without AI', () => {
  const markup = renderAssistantMessage({
    mode: 'basic',
    coverage: 'none',
    sources: [],
    content:
      'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.',
  })
  assert.equal(markup.includes(BASIC_NOTICE), false)
})

test('the privacy notice says questions are processed by an external AI service', async () => {
  const { default: AgentPanel } = await vite.ssrLoadModule(
    '/src/features/agent/components/AgentPanel.jsx',
  )
  agentStore.getState().open()
  const html = renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(AgentPanel, { id: 'tracebot-panel' }),
    ),
  )
  agentStore.getState().minimize()

  assert.match(
    html,
    /Não digite dados pessoais: as perguntas são processadas por um serviço de IA externo\./,
  )
})
