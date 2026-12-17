// Configuração do Assistente lida do ambiente (plano §6.8). O objeto devolvido
// por readAgentConfig pode ir para logs e para o /health: ele nunca carrega a
// GEMINI_API_KEY, só o provedor escolhido.

const SUPPORTED_PROVIDERS = new Set(['gemini', 'basic', 'fake'])
const DEFAULT_EMBEDDING_MODEL = 'gemini-embedding-001'
const DEFAULT_EMBEDDING_DIMENSIONS = 768
const MAX_EMBEDDING_DIMENSIONS = 3072
const DEFAULT_MIN_SIMILARITY = 0.55
const DEFAULT_CHUNK_MAX_CHARS = 1200
const MIN_CHUNK_MAX_CHARS = 200

class LlmAdapterConfigurationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'LlmAdapterConfigurationError'
  }
}

function readText(env, name) {
  const value = env?.[name]
  return typeof value === 'string' ? value.trim() : ''
}

function hasGeminiApiKey(env) {
  return readText(env, 'GEMINI_API_KEY') !== ''
}

// Com a chave, o provedor é o Gemini; sem ela, o modo básico (extrativo).
// LLM_PROVIDER só serve para forçar `basic` (ou o apelido `fake` dos testes)
// mesmo com a chave; `gemini` sem chave continua em modo básico. O modo
// demonstrativo não muda a escolha.
function getLlmProviderName({ env = process.env } = {}) {
  const explicit = readText(env, 'LLM_PROVIDER')
  if (explicit && explicit !== 'gemini') return explicit
  return hasGeminiApiKey(env) ? 'gemini' : 'basic'
}

function readNumber(env, name, fallback, { integer, min, max, minExclusive }) {
  const raw = readText(env, name)
  if (raw === '') return fallback

  const value = Number(raw)
  const valid =
    Number.isFinite(value) &&
    (!integer || Number.isInteger(value)) &&
    (minExclusive ? value > min : value >= min) &&
    value <= max
  if (!valid) {
    throw new LlmAdapterConfigurationError(`${name} is invalid: "${raw}"`)
  }
  return value
}

function readEmbeddingConfig(env = process.env) {
  return {
    embeddingModel:
      readText(env, 'GEMINI_EMBEDDING_MODEL') || DEFAULT_EMBEDDING_MODEL,
    embeddingDimensions: readNumber(
      env,
      'AGENT_EMBEDDING_DIMENSIONS',
      DEFAULT_EMBEDDING_DIMENSIONS,
      { integer: true, min: 1, max: MAX_EMBEDDING_DIMENSIONS },
    ),
    minSimilarity: readNumber(
      env,
      'AGENT_MIN_SIMILARITY',
      DEFAULT_MIN_SIMILARITY,
      { min: 0, minExclusive: true, max: 1 },
    ),
    chunkMaxChars: readNumber(
      env,
      'AGENT_CHUNK_MAX_CHARS',
      DEFAULT_CHUNK_MAX_CHARS,
      { integer: true, min: MIN_CHUNK_MAX_CHARS, max: Number.MAX_SAFE_INTEGER },
    ),
  }
}

function readAgentConfig(env = process.env) {
  const provider = getLlmProviderName({ env })
  if (!SUPPORTED_PROVIDERS.has(provider)) {
    throw new LlmAdapterConfigurationError(
      `Unsupported LLM_PROVIDER "${provider}"`,
    )
  }

  const geminiModel =
    provider === 'gemini'
      ? readText(env, 'GEMINI_MODEL').replace(/^models\//, '')
      : null
  if (provider === 'gemini' && !geminiModel) {
    throw new LlmAdapterConfigurationError(
      'GEMINI_MODEL must be configured when GEMINI_API_KEY is set',
    )
  }

  const { embeddingModel, embeddingDimensions, minSimilarity, chunkMaxChars } =
    readEmbeddingConfig(env)
  return {
    provider,
    geminiModel,
    embeddingModel,
    embeddingDimensions,
    minSimilarity,
    chunkMaxChars,
  }
}

export {
  DEFAULT_CHUNK_MAX_CHARS,
  DEFAULT_EMBEDDING_DIMENSIONS,
  DEFAULT_EMBEDDING_MODEL,
  getLlmProviderName,
  LlmAdapterConfigurationError,
  readAgentConfig,
  readEmbeddingConfig,
}
