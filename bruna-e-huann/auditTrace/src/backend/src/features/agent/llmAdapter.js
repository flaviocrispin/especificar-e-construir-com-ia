import {
  getLlmProviderName,
  LlmAdapterConfigurationError,
  readAgentConfig,
} from './agentConfig.js'
import { createBasicAnswerer } from './basicAnswerer.js'
import { createGeminiClient } from './geminiClient.js'
import { createGeminiLlmAdapter } from './geminiLlmAdapter.js'

// Apelido mantido para os testes e a avaliação, que usam o modo básico com o
// nome antigo (plano §6.6).
function createFakeLlmAdapter() {
  return createBasicAnswerer()
}

function readThinkingBudget(env) {
  const raw = env?.GEMINI_THINKING_BUDGET?.trim?.() ?? ''
  if (raw === '') return undefined
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 0) {
    throw new LlmAdapterConfigurationError(
      `GEMINI_THINKING_BUDGET is invalid: "${raw}"`,
    )
  }
  return value
}

// Fábrica da porta `generate`. Com GEMINI_API_KEY, devolve o adaptador do
// Gemini ligado ao `fetch` recebido (injetável nos testes); sem ela, o modo
// básico. Configuração inválida lança LlmAdapterConfigurationError.
function createLlmAdapter({
  env = process.env,
  fetch = globalThis.fetch,
} = {}) {
  const config = readAgentConfig(env)
  if (config.provider !== 'gemini') return createBasicAnswerer()

  return createGeminiLlmAdapter({
    client: createGeminiClient({ apiKey: env.GEMINI_API_KEY.trim(), fetch }),
    model: config.geminiModel,
    thinkingBudget: readThinkingBudget(env),
  })
}

export {
  createFakeLlmAdapter,
  createLlmAdapter,
  getLlmProviderName,
  LlmAdapterConfigurationError,
}
