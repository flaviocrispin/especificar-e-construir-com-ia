import { Router } from 'express'
import { createAgentController } from './agentController.js'
import { loadKnowledgeBase } from './knowledgeBase.js'
import { createAgentLimiter } from './limiter.js'
import { createLlmAdapter, getLlmProviderName } from './llmAdapter.js'

function createAgentRoutes({
  env = process.env,
  demo = false,
  knowledge = loadKnowledgeBase(),
  limiter = createAgentLimiter({ env }),
  llmAdapter,
  llmAdapterFactory = () => createLlmAdapter({ env, demo }),
  timeoutMs,
  logger = console,
  now = Date.now,
} = {}) {
  const controller = createAgentController({
    knowledge,
    limiter,
    provider: getLlmProviderName({ env, demo }),
    llmAdapter,
    llmAdapterFactory,
    timeoutMs,
    logger,
    now,
  })
  const router = Router()
  router.post('/messages', controller.postMessage)
  router.get('/health', controller.sendHealth)
  router.get('/quota', controller.sendQuota)
  return router
}

export { createAgentRoutes }
