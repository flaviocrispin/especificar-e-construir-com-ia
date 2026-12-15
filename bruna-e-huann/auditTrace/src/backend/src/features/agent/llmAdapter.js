const FAKE_RESPONSE = Object.freeze({
  answer:
    'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.',
  sourceIds: [],
  coverage: 'none',
})

class LlmAdapterConfigurationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'LlmAdapterConfigurationError'
  }
}

function getLlmProviderName({ env = process.env, demo = false } = {}) {
  return demo && !env.LLM_API_KEY ? 'fake' : env.LLM_PROVIDER?.trim() || 'unconfigured'
}

function assertGenerateInput({ system, messages, signal }) {
  if (typeof system !== 'string' || system.trim() === '') {
    throw new TypeError('system must be a non-empty string')
  }
  if (
    !Array.isArray(messages) ||
    messages.some(
      (message) =>
        !message ||
        !['user', 'assistant'].includes(message.role) ||
        typeof message.content !== 'string',
    )
  ) {
    throw new TypeError('messages must contain user or assistant messages')
  }
  if (
    signal !== undefined &&
    (typeof signal !== 'object' || typeof signal.aborted !== 'boolean')
  ) {
    throw new TypeError('signal must be an AbortSignal')
  }
}

function createFakeLlmAdapter() {
  return {
    async generate({ system, messages, signal } = {}) {
      assertGenerateInput({ system, messages, signal })
      if (signal?.aborted) {
        const error = new Error('The LLM request was aborted.')
        error.name = 'AbortError'
        throw error
      }

      return {
        text: JSON.stringify(FAKE_RESPONSE),
        usage: { inputTokens: 0, outputTokens: 0 },
      }
    },
  }
}

function createLlmAdapter({ env = process.env, demo = false } = {}) {
  const provider = getLlmProviderName({ env, demo })

  if (provider === 'unconfigured') {
    throw new LlmAdapterConfigurationError(
      'LLM_PROVIDER must be configured outside demo mode',
    )
  }
  if (provider !== 'fake') {
    throw new LlmAdapterConfigurationError(
      `Unsupported LLM_PROVIDER "${provider}"`,
    )
  }

  return createFakeLlmAdapter()
}

export {
  createFakeLlmAdapter,
  createLlmAdapter,
  getLlmProviderName,
  LlmAdapterConfigurationError,
}
