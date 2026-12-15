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
 */
export { loadKnowledgeBase } from './knowledgeBase.js'
export { retrieveKnowledge } from './retriever.js'
