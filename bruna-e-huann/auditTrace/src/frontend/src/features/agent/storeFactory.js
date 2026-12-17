import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { AGENT_ALLOWED_ROUTES, AGENT_ANSWER_MODES } from './contracts.js'

// Chave nova: a versão em página guardava várias conversas em
// 'audittrace-agent-session'. O TraceBot guarda uma conversa só (spec H5).
const AGENT_CONVERSATION_STORAGE_KEY = 'audittrace-agent-conversation'
const MAX_HISTORY_MESSAGES = 20
const ACTIVITY_VALUES = new Set(['idle', 'loading', 'unread'])
const MESSAGE_ROLES = new Set(['user', 'assistant'])
const MESSAGE_COVERAGE_VALUES = new Set(['full', 'partial', 'none'])
const REFUSAL_KINDS = new Set(['operational', 'standard', 'topic'])
const MESSAGE_MODE_VALUES = new Set(AGENT_ANSWER_MODES)
const ALLOWED_ROUTE_SET = new Set(AGENT_ALLOWED_ROUTES)

function isUuid(value) {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  )
}

function createUuid() {
  if (typeof globalThis.crypto?.randomUUID !== 'function') {
    throw new Error('crypto.randomUUID is required for agent session IDs.')
  }
  return globalThis.crypto.randomUUID()
}

function getSessionStorage() {
  try {
    const storage = globalThis.sessionStorage
    if (!storage) throw new Error('sessionStorage is unavailable.')
    return storage
  } catch (error) {
    throw new Error('Unable to access sessionStorage for the agent store.', {
      cause: error,
    })
  }
}

function isStoredMessage(message) {
  return (
    message &&
    isUuid(message.id) &&
    MESSAGE_ROLES.has(message.role) &&
    typeof message.content === 'string' &&
    typeof message.createdAt === 'string'
  )
}

function isResetsAt(value) {
  return (
    value === null ||
    (typeof value === 'string' && !Number.isNaN(Date.parse(value)))
  )
}

function isRemaining(value) {
  return Number.isSafeInteger(value) && value >= 0
}

function sanitizeStoredConversation(conversation) {
  if (
    !conversation ||
    !isUuid(conversation.id) ||
    !Array.isArray(conversation.messages)
  ) {
    return null
  }

  const messages = conversation.messages.filter(isStoredMessage)
  const sanitizedMessages = messages.map((message) => ({
    id: message.id,
    role: message.role,
    content: message.content,
    createdAt: message.createdAt,
    ...(Array.isArray(message.sources)
      ? {
          sources: message.sources.filter(
            (source) =>
              source &&
              typeof source.id === 'string' &&
              typeof source.title === 'string' &&
              ALLOWED_ROUTE_SET.has(source.route) &&
              typeof source.excerpt === 'string',
          ),
        }
      : {}),
    ...(MESSAGE_COVERAGE_VALUES.has(message.coverage)
      ? { coverage: message.coverage }
      : {}),
    ...(ALLOWED_ROUTE_SET.has(message.suggestedRoute)
      ? { suggestedRoute: message.suggestedRoute }
      : {}),
    ...(REFUSAL_KINDS.has(message.refusalKind)
      ? { refusalKind: message.refusalKind }
      : {}),
    ...(MESSAGE_MODE_VALUES.has(message.mode) ? { mode: message.mode } : {}),
  }))
  return {
    id: conversation.id,
    messages: sanitizedMessages,
    questionCount:
      Number.isSafeInteger(conversation.questionCount) &&
      conversation.questionCount >= 0
        ? conversation.questionCount
        : messages.filter(({ role }) => role === 'user').length,
    createdAt:
      typeof conversation.createdAt === 'string'
        ? conversation.createdAt
        : new Date(0).toISOString(),
    updatedAt:
      typeof conversation.updatedAt === 'string'
        ? conversation.updatedAt
        : new Date(0).toISOString(),
  }
}

function createAgentStore({
  identityStore,
  storage = getSessionStorage(),
  createId = createUuid,
  now = () => new Date(),
} = {}) {
  if (!identityStore || typeof identityStore.subscribe !== 'function') {
    throw new TypeError('identityStore.subscribe is required')
  }

  const jsonStorage = createJSONStorage(() => storage)
  if (!jsonStorage) throw new Error('Agent session storage is unavailable.')

  function createEmptyConversation() {
    const timestamp = now().toISOString()
    return {
      id: createId(),
      messages: [],
      questionCount: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
  }

  const useAgentStore = create(
    persist(
      (set, get) => ({
        conversation: createEmptyConversation(),
        remaining: null,
        resetsAt: null,
        // Estado de interface: não é persistido (design.md §4.6).
        isOpen: false,
        activity: 'idle',

        addMessage(message) {
          if (
            !message ||
            !MESSAGE_ROLES.has(message.role) ||
            typeof message.content !== 'string'
          ) {
            throw new TypeError('A message requires a valid role and content.')
          }

          const { conversation } = get()
          const timestamp = now().toISOString()
          const storedMessage = {
            id: createId(),
            role: message.role,
            content: message.content,
            createdAt: timestamp,
            ...(Array.isArray(message.sources)
              ? { sources: message.sources }
              : {}),
            ...(MESSAGE_COVERAGE_VALUES.has(message.coverage)
              ? { coverage: message.coverage }
              : {}),
            ...(ALLOWED_ROUTE_SET.has(message.suggestedRoute)
              ? { suggestedRoute: message.suggestedRoute }
              : {}),
            ...(REFUSAL_KINDS.has(message.refusalKind)
              ? { refusalKind: message.refusalKind }
              : {}),
            ...(MESSAGE_MODE_VALUES.has(message.mode)
              ? { mode: message.mode }
              : {}),
          }
          set({
            conversation: {
              ...conversation,
              messages: [...conversation.messages, storedMessage],
              questionCount:
                conversation.questionCount + (message.role === 'user' ? 1 : 0),
              updatedAt: timestamp,
            },
          })
          return storedMessage.id
        },

        getHistory() {
          return get()
            .conversation.messages.map(({ role, content }) => ({
              role,
              content,
            }))
            .slice(-MAX_HISTORY_MESSAGES)
        },

        setQuotaFromServer({ remaining, resetsAt } = {}) {
          if (!isRemaining(remaining) || !isResetsAt(resetsAt)) {
            throw new TypeError(
              'The quota requires a non-negative remaining and an ISO resetsAt.',
            )
          }
          set({ remaining, resetsAt })
        },

        // Reabrir o painel marca a resposta nova como vista (CA10.7).
        open() {
          set((state) => ({
            isOpen: true,
            activity: state.activity === 'unread' ? 'idle' : state.activity,
          }))
        },

        minimize() {
          set({ isOpen: false })
        },

        setActivity(activity) {
          if (!ACTIVITY_VALUES.has(activity)) {
            throw new TypeError('activity must be idle, loading or unread')
          }
          set({ activity })
        },

        // "Reiniciar sessão": apaga a conversa e começa outra. A cota é da
        // semana do navegador e não volta (CA6.10).
        resetSession() {
          set({ conversation: createEmptyConversation(), activity: 'idle' })
        },
      }),
      {
        name: AGENT_CONVERSATION_STORAGE_KEY,
        storage: jsonStorage,
        partialize: ({ conversation, remaining, resetsAt }) => ({
          conversation,
          remaining,
          resetsAt,
        }),
        merge: (persistedState, currentState) => {
          const persisted =
            persistedState && typeof persistedState === 'object'
              ? persistedState
              : {}
          const conversation = sanitizeStoredConversation(
            persisted.conversation,
          )
          const hasQuota =
            isRemaining(persisted.remaining) && isResetsAt(persisted.resetsAt)

          return {
            ...currentState,
            conversation: conversation ?? currentState.conversation,
            remaining: hasQuota ? persisted.remaining : null,
            resetsAt: hasQuota ? persisted.resetsAt : null,
          }
        },
      },
    ),
  )

  identityStore.subscribe((state, previousState) => {
    if (state.selectedActorId !== previousState.selectedActorId) {
      useAgentStore.getState().resetSession()
    }
  })

  return useAgentStore
}

export { AGENT_CONVERSATION_STORAGE_KEY, createAgentStore }
