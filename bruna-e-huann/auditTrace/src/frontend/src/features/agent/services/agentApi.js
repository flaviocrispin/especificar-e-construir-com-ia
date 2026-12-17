import { ApiError, apiClient } from '../../../shared/api/apiClient.js'
import {
  AGENT_ALLOWED_ROUTES,
  AGENT_ANSWER_MODES,
  AGENT_API_PATHS,
  AGENT_CLIENT_HEADER,
} from '../contracts.js'
import { getAgentClientId } from './agentClientId.js'

const AGENT_API_TIMEOUT_MS = 60_000
const AGENT_COVERAGE_VALUES = new Set(['full', 'partial', 'none'])
const ALLOWED_ROUTE_SET = new Set(AGENT_ALLOWED_ROUTES)
const ANSWER_MODE_SET = new Set(AGENT_ANSWER_MODES)

function isResetsAt(value) {
  return (
    value === null ||
    (typeof value === 'string' && !Number.isNaN(Date.parse(value)))
  )
}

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
    isResetsAt(value.resetsAt) &&
    (value.suggestedRoute === undefined ||
      ALLOWED_ROUTE_SET.has(value.suggestedRoute)) &&
    (value.mode === undefined || ANSWER_MODE_SET.has(value.mode))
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

function isAgentQuotaResponse(value) {
  return (
    value &&
    Number.isSafeInteger(value.limit) &&
    value.limit > 0 &&
    Number.isSafeInteger(value.remaining) &&
    value.remaining >= 0 &&
    value.remaining <= value.limit &&
    isResetsAt(value.resetsAt)
  )
}

function assertClientId(clientId) {
  if (typeof clientId !== 'string' || clientId.trim() === '') {
    throw new ApiError({
      code: 'VALIDATION_ERROR',
      message: 'An agent client ID is required.',
    })
  }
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
  clientId = getAgentClientId(),
  signal,
}) {
  assertClientId(clientId)

  const data = await apiClient.post(
    AGENT_API_PATHS.messages,
    { conversationId, question, history },
    {
      headers: { [AGENT_CLIENT_HEADER]: clientId },
      signal,
      timeoutMs: AGENT_API_TIMEOUT_MS,
    },
  )
  if (!isAgentMessageResponse(data)) throwUnexpectedResponse()
  return data
}

async function getAgentQuota({ clientId = getAgentClientId(), signal } = {}) {
  assertClientId(clientId)
  const data = await apiClient.get(AGENT_API_PATHS.quota, {
    headers: { [AGENT_CLIENT_HEADER]: clientId },
    signal,
  })
  if (!isAgentQuotaResponse(data)) throwUnexpectedResponse()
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
  getAgentQuota,
  isAgentHealthResponse,
  isAgentMessageResponse,
  isAgentQuotaResponse,
  sendAgentMessage,
}
