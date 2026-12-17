import { ProviderAuthError, ProviderQuotaError } from './geminiClient.js'
import { retrieveKnowledge } from './retriever.js'

// Busca híbrida (plano §6.4): BM25 para códigos exatos ("R03", "A.5.19") e
// vetores para paráfrases e sinônimos, unidos por Reciprocal Rank Fusion.
// Se o embedding da pergunta falhar, a busca segue só com BM25: a falha de
// embedding nunca vira erro para quem pergunta.

const DEFAULT_LIMIT = 5
const DEFAULT_CANDIDATE_LIMIT = 10
const DEFAULT_EMBED_TIMEOUT_MS = 5_000
const DEFAULT_RRF_K = 60

class EmbeddingTimeoutError extends Error {
  constructor() {
    super('The query embedding timed out')
    this.name = 'EmbeddingTimeoutError'
  }
}

// RRF: score = Σ 1 / (k + posição). Empates ficam com quem veio do BM25
// (na ordem do BM25) e, depois, na ordem do lado vetorial.
function fuseRankings(
  lexicalIds,
  vectorIds,
  { k = DEFAULT_RRF_K, limit = DEFAULT_LIMIT } = {},
) {
  const scores = new Map()
  const lexicalRank = new Map()
  const vectorRank = new Map()

  lexicalIds.forEach((id, position) => {
    scores.set(id, (scores.get(id) ?? 0) + 1 / (k + position + 1))
    if (!lexicalRank.has(id)) lexicalRank.set(id, position)
  })
  vectorIds.forEach((id, position) => {
    scores.set(id, (scores.get(id) ?? 0) + 1 / (k + position + 1))
    if (!vectorRank.has(id)) vectorRank.set(id, position)
  })

  return [...scores.keys()]
    .sort((left, right) => {
      const byScore = scores.get(right) - scores.get(left)
      if (byScore !== 0) return byScore
      const leftLexical = lexicalRank.get(left) ?? Infinity
      const rightLexical = lexicalRank.get(right) ?? Infinity
      if (leftLexical !== rightLexical) return leftLexical - rightLexical
      return (
        (vectorRank.get(left) ?? Infinity) - (vectorRank.get(right) ?? Infinity)
      )
    })
    .slice(0, limit)
}

function getFallbackReason(error) {
  if (error instanceof EmbeddingTimeoutError) return 'embedding_timeout'
  if (error instanceof ProviderQuotaError) return 'provider_quota'
  if (error instanceof ProviderAuthError) return 'provider_auth_error'
  return 'embedding_error'
}

function embedWithTimeout(embedder, query, timeoutMs) {
  const controller = new AbortController()
  let timeout
  const deadline = new Promise((_resolve, reject) => {
    timeout = setTimeout(() => {
      const error = new EmbeddingTimeoutError()
      controller.abort(error)
      reject(error)
    }, timeoutMs)
  })

  return Promise.race([
    Promise.resolve().then(() =>
      embedder.embedQuery(query, { signal: controller.signal }),
    ),
    deadline,
  ]).finally(() => clearTimeout(timeout))
}

function createHybridRetriever({
  knowledge,
  vectorStore,
  embedder,
  minSimilarity = 0.55,
  limit = DEFAULT_LIMIT,
  candidateLimit = DEFAULT_CANDIDATE_LIMIT,
  embedTimeoutMs = DEFAULT_EMBED_TIMEOUT_MS,
  rrfK = DEFAULT_RRF_K,
}) {
  if (!Array.isArray(knowledge)) {
    throw new TypeError('knowledge must be an array')
  }
  const chunksById = new Map(knowledge.map((chunk) => [chunk.chunkId, chunk]))

  function withoutScore(chunk) {
    const copy = { ...chunk }
    delete copy.score
    return copy
  }

  // `allowEmbedding: false` é usado pelo controller quando o provedor está
  // em cooldown ou indisponível: não há por que tentar o embedding.
  async function retrieve(query, { allowEmbedding = true } = {}) {
    const lexical = retrieveKnowledge(knowledge, query, {
      limit: Math.max(limit, candidateLimit),
    })

    function lexicalOnly(fallbackReason, error) {
      return {
        chunks: lexical.slice(0, limit).map(withoutScore),
        retrieval: 'lexical',
        fallbackReason,
        ...(error ? { error } : {}),
      }
    }

    if (!embedder) return lexicalOnly('provider_not_configured')
    if (!allowEmbedding) return lexicalOnly('provider_unavailable')
    if (!vectorStore || vectorStore.size === 0) {
      return lexicalOnly('vector_index_unavailable')
    }

    let vectorHits
    try {
      const vector = await embedWithTimeout(embedder, query, embedTimeoutMs)
      vectorHits = vectorStore.search(vector, {
        limit: candidateLimit,
        minSimilarity,
      })
    } catch (error) {
      return lexicalOnly(getFallbackReason(error), error)
    }

    const fusedIds = fuseRankings(
      lexical.map(({ chunkId }) => chunkId),
      vectorHits.map(({ chunkId }) => chunkId),
      { k: rrfK, limit },
    )
    return {
      chunks: fusedIds.map((chunkId) => chunksById.get(chunkId)),
      retrieval: 'hybrid',
    }
  }

  return { retrieve }
}

export { createHybridRetriever, EmbeddingTimeoutError, fuseRankings }
