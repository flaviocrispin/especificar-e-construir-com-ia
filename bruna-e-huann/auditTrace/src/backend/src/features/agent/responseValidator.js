const DEFAULT_REFUSAL =
  'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.'
const RESPONSE_FIELDS = new Set([
  'answer',
  'sourceIds',
  'coverage',
  'suggestedRoute',
])
const COVERAGE_VALUES = new Set(['full', 'partial', 'none'])
const AGENT_ALLOWED_ROUTES = Object.freeze([
  '/dashboard',
  '/compras',
  '/fornecedores',
  '/alertas',
  '/auditoria',
  '/politicas-e-padroes',
])
const ALLOWED_ROUTES = new Set(AGENT_ALLOWED_ROUTES)

function refusal(suggestedRoute) {
  return {
    answer: DEFAULT_REFUSAL,
    sources: [],
    coverage: 'none',
    ...(suggestedRoute ? { suggestedRoute } : {}),
  }
}

function parseResponse(text) {
  if (typeof text !== 'string') return null

  let value
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }

  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  if (Object.keys(value).some((key) => !RESPONSE_FIELDS.has(key))) return null
  if (
    typeof value.answer !== 'string' ||
    value.answer.trim() === '' ||
    !Array.isArray(value.sourceIds) ||
    value.sourceIds.some(
      (sourceId) => typeof sourceId !== 'string' || sourceId.trim() === '',
    ) ||
    new Set(value.sourceIds).size !== value.sourceIds.length ||
    !COVERAGE_VALUES.has(value.coverage)
  ) {
    return null
  }
  if (
    value.suggestedRoute !== undefined &&
    (typeof value.suggestedRoute !== 'string' ||
      !ALLOWED_ROUTES.has(value.suggestedRoute))
  ) {
    return null
  }

  return value
}

function validateGeneratedResponse({ text, retrievedChunks } = {}) {
  if (!Array.isArray(retrievedChunks)) {
    throw new TypeError('retrievedChunks must be an array')
  }

  const response = parseResponse(text)
  if (!response) return refusal()

  const availableChunks = new Map()
  for (const chunk of retrievedChunks) {
    if (
      !chunk ||
      typeof chunk.id !== 'string' ||
      typeof chunk.title !== 'string' ||
      typeof chunk.route !== 'string' ||
      typeof chunk.text !== 'string'
    ) {
      throw new TypeError('retrievedChunks contains an invalid source')
    }
    if (!availableChunks.has(chunk.id)) {
      availableChunks.set(chunk.id, chunk)
    }
  }

  const hasOnlyAvailableSources = response.sourceIds.every((sourceId) =>
    availableChunks.has(sourceId),
  )
  if (!hasOnlyAvailableSources) return refusal()

  if (response.coverage === 'none') {
    if (response.sourceIds.length > 0) return refusal()
    return refusal(response.suggestedRoute)
  }
  if (response.sourceIds.length === 0) return refusal()

  return {
    answer: response.answer,
    sources: response.sourceIds.map((id) => {
      const { title, route, text: excerpt } = availableChunks.get(id)
      return { id, title, route, excerpt }
    }),
    coverage: response.coverage,
    ...(response.suggestedRoute
      ? { suggestedRoute: response.suggestedRoute }
      : {}),
  }
}

export {
  AGENT_ALLOWED_ROUTES,
  DEFAULT_REFUSAL,
  validateGeneratedResponse,
}
