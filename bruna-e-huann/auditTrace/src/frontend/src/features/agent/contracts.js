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
 * @property {number} remaining Perguntas restantes na semana do navegador.
 * @property {string | null} resetsAt Renovação da cota (ISO 8601).
 * @property {string} [suggestedRoute]
 * @property {'ai' | 'basic'} [mode] `basic`: resposta montada direto da base, sem IA.
 *
 * @typedef {object} AgentQuotaResponse
 * @property {number} limit
 * @property {number} remaining
 * @property {string | null} resetsAt
 */
const AGENT_API_PATHS = Object.freeze({
  messages: '/agent/messages',
  health: '/agent/health',
  quota: '/agent/quota',
})

const AGENT_CLIENT_HEADER = 'X-Agent-Client'
const AGENT_ALLOWED_ROUTES = Object.freeze([
  '/dashboard',
  '/compras',
  '/fornecedores',
  '/alertas',
  '/auditoria',
  '/politicas-e-padroes',
])

// Modo da resposta (Fase 10): `ai` (redigida pelo Gemini) ou `basic`
// (trecho da base, sem IA). Servidores antigos não enviam o campo.
const AGENT_ANSWER_MODES = Object.freeze(['ai', 'basic'])

export {
  AGENT_ALLOWED_ROUTES,
  AGENT_ANSWER_MODES,
  AGENT_API_PATHS,
  AGENT_CLIENT_HEADER,
}
