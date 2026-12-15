import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { AGENT_ALLOWED_ROUTES } from './contracts.js'

const AGENT_SESSION_STORAGE_KEY = 'audittrace-agent-session'
const MAX_CONVERSATIONS = 5
const MAX_SESSION_QUESTIONS = 30
const MESSAGE_ROLES = new Set(['user', 'assistant'])
const MESSAGE_COVERAGE_VALUES = new Set(['full', 'partial', 'none'])
const REFUSAL_KINDS = new Set(['operational', 'standard', 'topic'])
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

function sanitizeStoredConversation(conversation) {
  if (
    !conversation ||
    !isUuid(conversation.id) ||
    typeof conversation.title !== 'string' ||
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
  }))
  return {
    id: conversation.id,
    title: conversation.title,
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

  const useAgentStore = create(
    persist(
      (set, get) => ({
        sessionId: createId(),
        conversations: [],
        activeConversationId: null,
        remaining: null,

        createConversation() {
          const current = get()
          const emptyConversation = current.conversations.find(
            ({ messages }) => messages.length === 0,
          )
          if (emptyConversation) {
            set({ activeConversationId: emptyConversation.id })
            return emptyConversation.id
          }
          if (current.conversations.length >= MAX_CONVERSATIONS) return null

          const timestamp = now().toISOString()
          const conversation = {
            id: createId(),
            title: '',
            messages: [],
            questionCount: 0,
            createdAt: timestamp,
            updatedAt: timestamp,
          }
          set((state) => ({
            conversations: [conversation, ...state.conversations],
            activeConversationId: conversation.id,
          }))
          return conversation.id
        },

        selectConversation(conversationId) {
          if (!get().conversations.some(({ id }) => id === conversationId)) {
            return false
          }
          set({ activeConversationId: conversationId })
          return true
        },

        addMessage(conversationId, message) {
          if (
            !message ||
            !MESSAGE_ROLES.has(message.role) ||
            typeof message.content !== 'string'
          ) {
            throw new TypeError('A message requires a valid role and content.')
          }

          const conversation = get().conversations.find(
            ({ id }) => id === conversationId,
          )
          if (!conversation) return null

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
          }
          const messages = [...conversation.messages, storedMessage]
          const updatedConversation = {
            ...conversation,
            title:
              conversation.title ||
              (message.role === 'user'
                ? message.content.trim().slice(0, 60)
                : ''),
            messages,
            questionCount:
              conversation.questionCount + (message.role === 'user' ? 1 : 0),
            updatedAt: timestamp,
          }

          set((state) => ({
            conversations: [
              updatedConversation,
              ...state.conversations.filter(({ id }) => id !== conversationId),
            ],
          }))
          return storedMessage.id
        },

        setRemainingFromServer(remaining) {
          if (
            !Number.isSafeInteger(remaining) ||
            remaining < 0 ||
            remaining > MAX_SESSION_QUESTIONS
          ) {
            throw new TypeError('remaining must be a server quota from 0 to 30')
          }
          set({ remaining })
        },

        resetSession() {
          set({
            sessionId: createId(),
            conversations: [],
            activeConversationId: null,
            remaining: null,
          })
        },
      }),
      {
        name: AGENT_SESSION_STORAGE_KEY,
        storage: jsonStorage,
        partialize: ({
          sessionId,
          conversations,
          activeConversationId,
          remaining,
        }) => ({
          sessionId,
          conversations,
          activeConversationId,
          remaining,
        }),
        merge: (persistedState, currentState) => {
          const persisted =
            persistedState && typeof persistedState === 'object'
              ? persistedState
              : {}
          const conversations = Array.isArray(persisted.conversations)
            ? persisted.conversations
                .map(sanitizeStoredConversation)
                .filter(Boolean)
                .slice(0, MAX_CONVERSATIONS)
            : []
          const activeConversationId = conversations.some(
            ({ id }) => id === persisted.activeConversationId,
          )
            ? persisted.activeConversationId
            : null

          return {
            ...currentState,
            sessionId: isUuid(persisted.sessionId)
              ? persisted.sessionId
              : currentState.sessionId,
            conversations,
            activeConversationId,
            remaining:
              Number.isSafeInteger(persisted.remaining) &&
              persisted.remaining >= 0 &&
              persisted.remaining <= MAX_SESSION_QUESTIONS
                ? persisted.remaining
                : null,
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

export {
  AGENT_SESSION_STORAGE_KEY,
  createAgentStore,
  MAX_CONVERSATIONS,
  MAX_SESSION_QUESTIONS,
}
