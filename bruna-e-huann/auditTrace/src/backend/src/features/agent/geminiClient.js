// Único módulo que conhece a URL do Google AI Studio e a GEMINI_API_KEY
// (plano §6.5 e §6.11). A chave vai só no cabeçalho `x-goog-api-key`, nunca
// na URL, e é removida de qualquer mensagem de erro. O `fetch` é injetável
// para que nenhum teste use a rede.

const DEFAULT_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'
const DEFAULT_RETRY_AFTER_MS = 60_000
const RETRY_INFO_TYPE = 'type.googleapis.com/google.rpc.RetryInfo'
const ERROR_INFO_TYPE = 'type.googleapis.com/google.rpc.ErrorInfo'

class ProviderError extends Error {
  constructor(message = 'Gemini request failed', { status = null } = {}) {
    super(message)
    this.name = 'ProviderError'
    this.status = status
  }
}

// Cota do provedor esgotada (429): vira modo básico com cooldown.
class ProviderQuotaError extends ProviderError {
  constructor(
    message = 'Gemini quota exhausted',
    { retryAfterMs = DEFAULT_RETRY_AFTER_MS, status = 429 } = {},
  ) {
    super(message, { status })
    this.name = 'ProviderQuotaError'
    this.retryAfterMs = retryAfterMs
  }
}

// Chave inválida, sem permissão ou modelo inexistente: não se resolve
// tentando de novo; vira modo básico até o processo reiniciar.
class ProviderAuthError extends ProviderError {
  constructor(message = 'Gemini rejected the credentials', options = {}) {
    super(message, options)
    this.name = 'ProviderAuthError'
  }
}

// Falha passageira (5xx ou rede): uma nova tentativa, depois erro 502.
class ProviderTransientError extends ProviderError {
  constructor(message = 'Gemini is temporarily unavailable', options = {}) {
    super(message, options)
    this.name = 'ProviderTransientError'
  }
}

function createAbortError() {
  const error = new Error('The Gemini request was aborted.')
  error.name = 'AbortError'
  return error
}

function parseRetryDelay(details) {
  const retryInfo = Array.isArray(details)
    ? details.find((detail) => detail?.['@type'] === RETRY_INFO_TYPE)
    : undefined
  const seconds = Number.parseFloat(String(retryInfo?.retryDelay ?? ''))
  return Number.isFinite(seconds) && seconds >= 0
    ? Math.ceil(seconds * 1000)
    : DEFAULT_RETRY_AFTER_MS
}

function isApiKeyError(details, message) {
  const hasReason =
    Array.isArray(details) &&
    details.some(
      (detail) =>
        detail?.['@type'] === ERROR_INFO_TYPE &&
        detail.reason === 'API_KEY_INVALID',
    )
  return hasReason || /api key/i.test(message)
}

function createGeminiClient({
  apiKey,
  fetch: fetchImpl = globalThis.fetch,
  baseUrl = DEFAULT_BASE_URL,
} = {}) {
  if (typeof apiKey !== 'string' || apiKey.trim() === '') {
    throw new TypeError('apiKey must be a non-empty string')
  }
  if (typeof fetchImpl !== 'function') {
    throw new TypeError('fetch must be a function')
  }
  const key = apiKey.trim()

  function redact(value) {
    return String(value ?? '')
      .split(key)
      .join('[redacted]')
  }

  function toProviderError(status, payload) {
    const details = payload?.error?.details
    const message = redact(payload?.error?.message || `Gemini HTTP ${status}`)

    if (status === 429) {
      return new ProviderQuotaError(message, {
        retryAfterMs: parseRetryDelay(details),
      })
    }
    if (
      status === 401 ||
      status === 403 ||
      status === 404 ||
      (status === 400 && isApiKeyError(details, message))
    ) {
      return new ProviderAuthError(message, { status })
    }
    if (status >= 500) return new ProviderTransientError(message, { status })
    return new ProviderError(message, { status })
  }

  async function post(model, method, body, { signal } = {}) {
    const modelName = String(model).replace(/^models\//, '')
    const url = `${baseUrl}/models/${encodeURIComponent(modelName)}:${method}`

    let response
    try {
      response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        body: JSON.stringify(body),
        signal,
      })
    } catch (error) {
      if (error?.name === 'AbortError' || signal?.aborted) {
        throw createAbortError()
      }
      throw new ProviderTransientError(
        `Gemini network error: ${redact(error?.message)}`,
      )
    }

    let payload
    try {
      payload = await response.json()
    } catch {
      payload = null
    }

    if (!response.ok) throw toProviderError(response.status, payload)
    if (!payload || typeof payload !== 'object') {
      throw new ProviderTransientError('Gemini returned an invalid response', {
        status: response.status,
      })
    }
    return payload
  }

  return {
    generateContent: (model, body, options) =>
      post(model, 'generateContent', body, options),
    embedContent: (model, body, options) =>
      post(model, 'embedContent', body, options),
    batchEmbedContents: (model, body, options) =>
      post(model, 'batchEmbedContents', body, options),
  }
}

export {
  createGeminiClient,
  ProviderAuthError,
  ProviderError,
  ProviderQuotaError,
  ProviderTransientError,
}
