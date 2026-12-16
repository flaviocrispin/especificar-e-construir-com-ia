import { AGENT_ALLOWED_ROUTES } from '../../../../../auditTrace/src/frontend/src/features/agent/contracts.js'

const COVERAGE_VALUES = new Set(['full', 'partial', 'none'])
const ALLOWED_ROUTES = new Set(AGENT_ALLOWED_ROUTES)
const MAX_SESSION_QUESTIONS = 30

function isAgentSource(source) {
  return (
    source !== null &&
    typeof source === 'object' &&
    typeof source.id === 'string' &&
    typeof source.title === 'string' &&
    typeof source.excerpt === 'string' &&
    ALLOWED_ROUTES.has(source.route)
  )
}

/**
 * Confere um `AgentMessageResponse`, conforme o JSDoc de
 * auditTrace/src/frontend/src/features/agent/contracts.js.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
function isAgentResponse(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof value.answer === 'string' &&
    Array.isArray(value.sources) &&
    value.sources.every(isAgentSource) &&
    COVERAGE_VALUES.has(value.coverage) &&
    Number.isSafeInteger(value.remaining) &&
    value.remaining >= 0 &&
    value.remaining <= MAX_SESSION_QUESTIONS &&
    (value.suggestedRoute === undefined ||
      ALLOWED_ROUTES.has(value.suggestedRoute))
  )
}

export { isAgentResponse }
