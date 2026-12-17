/**
 * Public feature surface for cross-feature imports.
 *
 * @typedef {object} AgentMessageRequest
 * @property {string} conversationId
 * @property {string} question
 * @property {{role: 'user' | 'assistant', content: string}[]} history
 *
 * @typedef {object} AgentMessageResponse
 * @property {string} answer
 * @property {{id: string, title: string, route: string, excerpt: string}[]} sources
 * @property {'full' | 'partial' | 'none'} coverage
 * @property {number} remaining
 * @property {string} [suggestedRoute]
 */
export { loadKnowledgeBase } from './knowledgeBase.js'
export {
  createFakeLlmAdapter,
  createLlmAdapter,
  getLlmProviderName,
  LlmAdapterConfigurationError,
} from './llmAdapter.js'
export { retrieveKnowledge } from './retriever.js'
export {
  AgentRateLimitError,
  createAgentLimiter,
  DEFAULT_GLOBAL_DAILY_LIMIT,
  DEFAULT_IP_LIMIT_PER_HOUR,
  DEFAULT_WEEKLY_LIMIT,
  IP_WINDOW_MS,
  WEEKLY_WINDOW_MS,
} from './limiter.js'
export { createAgentRoutes } from './agentRoutes.js'
export {
  AGENT_ALLOWED_ROUTES,
  DEFAULT_REFUSAL,
  validateGeneratedResponse,
} from './responseValidator.js'
