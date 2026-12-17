import assert from 'node:assert/strict'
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
let agentStore
let agentStoreFactory
let identityStore
let demoActors
let AgentMessage
let getInternalDestination
let getConversationHistory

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
  agentStoreFactory = await vite.ssrLoadModule(
    '/src/features/agent/storeFactory.js',
  )
  ;({ AgentMessage, getInternalDestination } = await vite.ssrLoadModule(
    '/src/features/agent/components/AgentMessage.jsx',
  ))
  ;({ getConversationHistory } = await vite.ssrLoadModule(
    '/src/features/agent/pages/AgentPage.jsx',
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

test('agent store persists UUID session, conversations and server remaining', () => {
  agentStore.getState().resetSession()
  const initial = agentStore.getState()
  assert.match(
    initial.sessionId,
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  )
  assert.equal(initial.remaining, null)

  const conversationId = initial.createConversation()
  initial.addMessage(conversationId, {
    role: 'user',
    content: 'How do I follow the policy?',
  })
  assert.equal(agentStore.getState().remaining, null)
  agentStore.getState().setRemainingFromServer(24)

  const persisted = JSON.parse(
    sessionStorage.getItem('audittrace-agent-session'),
  )
  assert.equal(persisted.state.sessionId, initial.sessionId)
  assert.equal(persisted.state.remaining, 24)
  assert.equal(persisted.state.conversations.length, 1)
  assert.equal(persisted.state.conversations[0].messages[0].role, 'user')
})

test('agent store caps conversations at five and reuses an empty conversation', () => {
  const identityStoreForTest = create((set) => ({
    selectedActorId: 'actor-a',
    selectActor: (selectedActorId) => set({ selectedActorId }),
  }))
  const useTestAgentStore = agentStoreFactory.createAgentStore({
    identityStore: identityStoreForTest,
    storage: new MemoryStorage(),
  })
  const firstConversation = useTestAgentStore.getState().createConversation()
  assert.equal(
    useTestAgentStore.getState().createConversation(),
    firstConversation,
  )

  useTestAgentStore.getState().addMessage(firstConversation, {
    role: 'user',
    content: 'First question',
  })
  for (let index = 1; index < 5; index += 1) {
    const conversationId = useTestAgentStore.getState().createConversation()
    useTestAgentStore.getState().addMessage(conversationId, {
      role: 'user',
      content: `Question ${index + 1}`,
    })
  }

  assert.equal(useTestAgentStore.getState().conversations.length, 5)
  assert.equal(useTestAgentStore.getState().createConversation(), null)
})

test('a question in conversation B only receives conversation B history', () => {
  const conversations = [
    {
      id: 'conversation-A',
      messages: [
        { role: 'user', content: 'Context exclusivo da conversa A' },
        { role: 'assistant', content: 'Resposta da conversa A' },
      ],
    },
    {
      id: 'conversation-B',
      messages: [
        { role: 'user', content: 'O que é R02?' },
        { role: 'assistant', content: 'Segregação de funções.' },
      ],
    },
  ]

  assert.deepEqual(getConversationHistory(conversations, 'conversation-B'), [
    { role: 'user', content: 'O que é R02?' },
    { role: 'assistant', content: 'Segregação de funções.' },
  ])
})

test('agent store resets its session when the selected identity changes', () => {
  const actorIds = demoActors.map(({ id }) => id)
  const currentActorId = identityStore.getState().selectedActorId
  const nextActorId = actorIds.find((id) => id !== currentActorId)
  agentStore.getState().resetSession()
  const oldSessionId = agentStore.getState().sessionId
  const conversationId = agentStore.getState().createConversation()
  agentStore.getState().addMessage(conversationId, {
    role: 'user',
    content: 'Identity-bound conversation',
  })
  agentStore.getState().setRemainingFromServer(12)

  identityStore.getState().selectActor(nextActorId)
  assert.notEqual(agentStore.getState().sessionId, oldSessionId)
  assert.deepEqual(agentStore.getState().conversations, [])
  assert.equal(agentStore.getState().remaining, null)

  identityStore.getState().selectActor(currentActorId)
})
