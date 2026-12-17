import { Router } from 'express'
import { readAgentConfig } from './agentConfig.js'
import { createAgentController } from './agentController.js'
import { createGeminiEmbedder } from './embedder.js'
import { createGeminiClient } from './geminiClient.js'
import { createHybridRetriever } from './hybridRetriever.js'
import { loadKnowledgeBase } from './knowledgeBase.js'
import { createAgentLimiter } from './limiter.js'
import { createLlmAdapter } from './llmAdapter.js'
import { createProviderState } from './providerState.js'
import {
  createVectorStore,
  DEFAULT_VECTOR_INDEX_PATH,
  loadVectorIndex,
} from './vectorStore.js'

function warn(logger, event) {
  if (typeof logger?.warn === 'function') logger.warn(JSON.stringify(event))
}

// Índice ausente ou malformado nunca derruba o boot: a busca segue só com
// BM25 e o /health mostra `vectorIndex.chunks: 0` (plano §6.6).
function loadDefaultVectorStore({ knowledge, config, logger }) {
  const options = {
    knowledge,
    model: config.embeddingModel,
    dimensions: config.embeddingDimensions,
  }
  try {
    return createVectorStore({
      ...options,
      index: loadVectorIndex(DEFAULT_VECTOR_INDEX_PATH),
    })
  } catch (error) {
    warn(logger, { event: 'agent_vector_index_invalid', error: error.name })
    return createVectorStore({ ...options, index: null })
  }
}

// Composição da feature. Todas as dependências são injetáveis para teste;
// `fetch` é o único caminho até a rede (Gemini) e os testes o substituem.
// Configuração inválida (provedor desconhecido, número inválido ou chave
// sem GEMINI_MODEL) falha no boot; a falta de chave só seleciona o modo
// básico.
function createAgentRoutes({
  env = process.env,
  knowledge,
  limiter,
  llmAdapter,
  llmAdapterFactory,
  fetch = globalThis.fetch,
  embedder,
  vectorStore,
  timeoutMs,
  providerRetryDelayMs,
  logger = console,
  now = Date.now,
} = {}) {
  const config = readAgentConfig(env)
  const isGemini = config.provider === 'gemini'
  const resolvedKnowledge =
    knowledge ?? loadKnowledgeBase({ chunkMaxChars: config.chunkMaxChars })
  const resolvedVectorStore =
    vectorStore ??
    loadDefaultVectorStore({ knowledge: resolvedKnowledge, config, logger })

  let resolvedEmbedder = null
  if (isGemini) {
    resolvedEmbedder =
      embedder !== undefined
        ? embedder
        : createGeminiEmbedder({
            client: createGeminiClient({
              apiKey: env.GEMINI_API_KEY.trim(),
              fetch,
            }),
            model: config.embeddingModel,
            dimensions: config.embeddingDimensions,
          })
  } else {
    warn(logger, {
      event: 'agent_basic_mode',
      provider: config.provider,
      fallbackReason: 'provider_not_configured',
    })
  }

  const controller = createAgentController({
    knowledge: resolvedKnowledge,
    limiter: limiter ?? createAgentLimiter({ env }),
    provider: config.provider,
    model: config.geminiModel,
    llmAdapter,
    llmAdapterFactory:
      llmAdapterFactory ?? (() => createLlmAdapter({ env, fetch })),
    retriever: createHybridRetriever({
      knowledge: resolvedKnowledge,
      vectorStore: resolvedVectorStore,
      embedder: resolvedEmbedder,
      minSimilarity: config.minSimilarity,
    }),
    embedder: resolvedEmbedder,
    vectorStore: resolvedVectorStore,
    embeddingModel: config.embeddingModel,
    embeddingDimensions: config.embeddingDimensions,
    providerState: createProviderState({ now }),
    timeoutMs,
    providerRetryDelayMs,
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
