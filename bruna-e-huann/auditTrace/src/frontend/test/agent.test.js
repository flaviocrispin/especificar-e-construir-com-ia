import assert from 'node:assert/strict'
import { after, afterEach, before, test } from 'node:test'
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
let vite
let agentApi
let agentStore
let agentStoreFactory
let identityStore
let demoActors

before(async () => {
  process.env.VITE_API_BASE_URL = '/api'
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: sessionStorage,
  })
  globalThis.location = { origin: 'http://localhost:5173' }

  vite = await createServer({
    root: frontendRoot,
    configFile: `${frontendRoot}/vite.config.js`,
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  })
  agentApi = await vite.ssrLoadModule('/src/features/agent/services/agentApi.js')
  agentStoreFactory = await vite.ssrLoadModule(
    '/src/features/agent/storeFactory.js',
  )
  ;({ useAgentStore: agentStore } = await vite.ssrLoadModule(
    '/src/features/agent/index.js',
  ))
  ;({ useIdentityStore: identityStore } = await vite.ssrLoadModule(
    '/src/shared/stores/identityStore.js',
  ))
  ;({ demoActors } = await vite.ssrLoadModule('/src/shared/mocks/demoActors.js'))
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
  agentStore?.getState().resetSession()
})

test('agent API sends the session header, JSON request and a 60-second timeout', async () => {
  const serverResponse = {
    answer: 'Use the approved process.',
    sources: [
      { id: 'R01', title: 'Policy guide', route: '/politicas-e-padroes' },
    ],
    coverage: 'full',
    remaining: 24,
  }
  const timeoutValues = []
  let requestUrl
  let requestOptions
  globalThis.AbortSignal.timeout = (milliseconds) => {
    timeoutValues.push(milliseconds)
    return originalAbortSignalTimeout(milliseconds)
  }
  globalThis.fetch = async (url, options) => {
    requestUrl = new URL(url)
    requestOptions = options
    return Response.json({ data: serverResponse })
  }

  const request = {
    conversationId: 'conversation-1',
    question: 'What is the approved process?',
    history: [],
    sessionId: 'session-123',
  }
  const response = await agentApi.sendAgentMessage(request)

  assert.deepEqual(response, serverResponse)
  assert.equal(requestUrl.pathname, '/api/agent/messages')
  assert.equal(requestOptions.method, 'POST')
  assert.equal(
    requestOptions.headers.get('x-agent-session'),
    request.sessionId,
  )
  assert.deepEqual(JSON.parse(requestOptions.body), {
    conversationId: request.conversationId,
    question: request.question,
    history: request.history,
  })
  assert.deepEqual(timeoutValues, [60_000])
})

test('agent API rejects malformed responses and a missing session ID', async () => {
  globalThis.fetch = async () =>
    Response.json({
      data: {
        answer: 'An answer without valid metadata.',
        sources: [],
        coverage: 'unsupported',
        remaining: 24,
      },
    })

  await assert.rejects(
    agentApi.sendAgentMessage({
      conversationId: 'conversation-1',
      question: 'Question',
      history: [],
      sessionId: 'session-123',
    }),
    { code: 'UNEXPECTED_RESPONSE' },
  )
  await assert.rejects(
    agentApi.sendAgentMessage({
      conversationId: 'conversation-1',
      question: 'Question',
      history: [],
      sessionId: '',
    }),
    { code: 'VALIDATION_ERROR' },
  )
})

test('agent health API returns the server health payload', async () => {
  const health = {
    provider: 'fake',
    documentCount: 4,
    globalLimitReached: false,
  }
  globalThis.fetch = async (url) => {
    assert.equal(new URL(url).pathname, '/api/agent/health')
    return Response.json({ data: health })
  }

  assert.deepEqual(await agentApi.getAgentHealth(), health)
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

  const persisted = JSON.parse(sessionStorage.getItem('audittrace-agent-session'))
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
