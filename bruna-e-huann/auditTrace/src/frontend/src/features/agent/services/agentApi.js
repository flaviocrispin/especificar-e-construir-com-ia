import { ApiError, apiClient } from '../../../shared/api/apiClient.js'
import {
  AGENT_ALLOWED_ROUTES,
  AGENT_API_PATHS,
  AGENT_SESSION_HEADER,
} from '../contracts.js'

const AGENT_API_TIMEOUT_MS = 60_000
const AGENT_COVERAGE_VALUES = new Set(['full', 'partial', 'none'])
const ALLOWED_ROUTE_SET = new Set(AGENT_ALLOWED_ROUTES)

function isAgentMessageResponse(value) {
  return (
    value &&
    typeof value.answer === 'string' &&
    Array.isArray(value.sources) &&
    value.sources.every(
      (source) =>
        typeof source?.id === 'string' &&
        typeof source.title === 'string' &&
        ALLOWED_ROUTE_SET.has(source.route) &&
        typeof source.excerpt === 'string',
    ) &&
    AGENT_COVERAGE_VALUES.has(value.coverage) &&
    Number.isSafeInteger(value.remaining) &&
    value.remaining >= 0 &&
    value.remaining <= 30 &&
    (value.suggestedRoute === undefined ||
      ALLOWED_ROUTE_SET.has(value.suggestedRoute))
  )
}

function isAgentHealthResponse(value) {
  return (
    value &&
    typeof value.provider === 'string' &&
    Number.isSafeInteger(value.documentCount) &&
    value.documentCount >= 0 &&
    typeof value.globalLimitReached === 'boolean'
  )
}

function throwUnexpectedResponse() {
  throw new ApiError({
    code: 'UNEXPECTED_RESPONSE',
    message: 'The agent API returned an invalid response.',
  })
}

async function sendAgentMessage({
  conversationId,
  question,
  history,
  sessionId,
  signal,
}) {
  if (typeof sessionId !== 'string' || sessionId.trim() === '') {
    throw new ApiError({
      code: 'VALIDATION_ERROR',
      message: 'An agent session ID is required.',
    })
  }

  const data = await apiClient.post(
    AGENT_API_PATHS.messages,
    { conversationId, question, history },
    {
      headers: { [AGENT_SESSION_HEADER]: sessionId },
      signal,
      timeoutMs: AGENT_API_TIMEOUT_MS,
    },
  )
  if (!isAgentMessageResponse(data)) throwUnexpectedResponse()
  return data
}

async function getAgentHealth({ signal } = {}) {
  const data = await apiClient.get(AGENT_API_PATHS.health, { signal })
  if (!isAgentHealthResponse(data)) throwUnexpectedResponse()
  return data
}

export {
  ALLOWED_ROUTE_SET,
  AGENT_API_TIMEOUT_MS,
  getAgentHealth,
  isAgentHealthResponse,
  isAgentMessageResponse,
  sendAgentMessage,
}
