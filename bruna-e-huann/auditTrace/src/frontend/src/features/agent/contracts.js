/**
 * @typedef {'user' | 'assistant'} AgentHistoryRole
 *
 * @typedef {object} AgentHistoryMessage
 * @property {AgentHistoryRole} role
 * @property {string} content
 *
 * @typedef {object} AgentMessageRequest
 * @property {string} conversationId
 * @property {string} question
 * @property {AgentHistoryMessage[]} history
 *
 * @typedef {object} AgentSource
 * @property {string} id
 * @property {string} title
 * @property {string} route
 * @property {string} excerpt
 *
 * @typedef {object} AgentMessageResponse
 * @property {string} answer
 * @property {AgentSource[]} sources
 * @property {'full' | 'partial' | 'none'} coverage
 * @property {number} remaining
 * @property {string} [suggestedRoute]
 */
const AGENT_API_PATHS = Object.freeze({
  messages: '/agent/messages',
  health: '/agent/health',
})

const AGENT_SESSION_HEADER = 'X-Agent-Session'
const AGENT_ALLOWED_ROUTES = Object.freeze([
  '/dashboard',
  '/compras',
  '/fornecedores',
  '/alertas',
  '/auditoria',
  '/politicas-e-padroes',
])

export { AGENT_ALLOWED_ROUTES, AGENT_API_PATHS, AGENT_SESSION_HEADER }
