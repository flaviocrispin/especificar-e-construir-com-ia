import { readFileSync } from 'node:fs'

const SCENARIOS = new Set(['default', 'error', 'timeout', 'coldStart'])

// A ordem importa: a primeira regra que casa com a pergunta vence.
const QUESTION_RULES = [
  [/A\.8\.24/i, 'missingNorm'],
  [/refer[eê]ncia ISO/i, 'r02TwoSources'],
  [/faixa de valor|aprovador substituto/i, 'partialR02'],
  [/aprova[cç][aã]o anterior|hist[oó]rico/i, 'followUpR01'],
  [/status da compra|compra\s*#\s*\d+/i, 'refusalOperational'],
  [/\bR01\b/i, 'r01'],
]
const FALLBACK_FIXTURE = 'refusalTopic'

const fixtureCache = new Map()

function loadFixture(name) {
  if (!fixtureCache.has(name)) {
    const url = new URL(`../fixtures/${name}.json`, import.meta.url)
    fixtureCache.set(name, JSON.parse(readFileSync(url, 'utf8')))
  }
  return structuredClone(fixtureCache.get(name))
}

function ok(body) {
  return { status: 200, body }
}

function apiError(status, code, message) {
  return { status, body: { error: { code, message } } }
}

function pickFixture(question) {
  const text = typeof question === 'string' ? question : ''
  const rule = QUESTION_RULES.find(([pattern]) => pattern.test(text))
  return rule ? rule[1] : FALLBACK_FIXTURE
}

/**
 * Decide a resposta simulada de uma requisição à API, sem navegador.
 * `{ hold: true }` significa que a requisição fica pendente.
 *
 * @param {string} scenario
 * @param {{ method: string, path: string, body?: { question?: string } }} request
 * @returns {{ status: number, body?: object } | { hold: true }}
 */
function resolveMockResponse(scenario, { method, path, body } = {}) {
  if (!SCENARIOS.has(scenario)) {
    throw new Error(`cenário desconhecido: ${scenario}`)
  }
  const route = `${String(method).toUpperCase()} ${String(path).split('?')[0]}`

  switch (route) {
    case 'GET /api/health':
      if (scenario === 'coldStart') return { hold: true }
      return ok({
        data: {
          status: 'ok',
          message: 'AuditTrace demo API is operational (in-memory data)',
        },
      })

    case 'GET /api/agent/health':
      return ok({
        data: { provider: 'fake', documentCount: 5, globalLimitReached: false },
      })

    case 'POST /api/agent/messages':
      if (scenario === 'error') {
        return apiError(500, 'INTERNAL_ERROR', 'Internal server error.')
      }
      if (scenario === 'timeout') return { hold: true }
      return ok(loadFixture(pickFixture(body?.question)))

    default:
      return apiError(404, 'NOT_FOUND', 'Route not found.')
  }
}

export { resolveMockResponse, SCENARIOS }
