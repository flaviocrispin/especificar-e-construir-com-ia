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
 * @property {number} remaining Perguntas restantes na semana do navegador.
 * @property {string | null} resetsAt Renovação da cota (ISO 8601), ou null antes da primeira pergunta.
 * @property {string} [suggestedRoute]
 * @property {'ai' | 'basic'} mode `basic`: resposta montada direto da base, sem IA (sem chave, cota do provedor ou recusa sem IA).
 *
 * Toda requisição envia o cabeçalho X-Agent-Client: código anônimo do navegador.
 *
 * @typedef {object} AgentQuotaResponse
 * @property {number} limit
 * @property {number} remaining
 * @property {string | null} resetsAt
 *
 * @typedef {object} AgentHealthResponse
 * @property {'gemini' | 'basic' | 'fake'} provider
 * @property {string | null} model
 * @property {'ai' | 'basic' | 'cooldown'} mode
 * @property {'hybrid' | 'lexical'} retrieval
 * @property {{chunks: number, staleChunks: number, model: string, dimensions: number}} vectorIndex
 * @property {number} documentCount
 * @property {boolean} globalLimitReached
 */
export {
  getLlmProviderName,
  LlmAdapterConfigurationError,
  readAgentConfig,
} from './agentConfig.js'
export { createBasicAnswerer } from './basicAnswerer.js'
export {
  createDeterministicEmbedder,
  createGeminiEmbedder,
} from './embedder.js'
export {
  createGeminiClient,
  ProviderAuthError,
  ProviderError,
  ProviderQuotaError,
  ProviderTransientError,
} from './geminiClient.js'
export { createGeminiLlmAdapter } from './geminiLlmAdapter.js'
export { createHybridRetriever, fuseRankings } from './hybridRetriever.js'
export { loadKnowledgeBase } from './knowledgeBase.js'
export { createFakeLlmAdapter, createLlmAdapter } from './llmAdapter.js'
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
  createVectorStore,
  loadVectorIndex,
  VectorIndexError,
  writeVectorIndex,
} from './vectorStore.js'
export {
  AGENT_ALLOWED_ROUTES,
  DEFAULT_REFUSAL,
  validateGeneratedResponse,
} from './responseValidator.js'
