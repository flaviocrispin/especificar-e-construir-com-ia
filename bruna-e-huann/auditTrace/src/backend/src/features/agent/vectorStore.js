import * as nodeFs from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// Vector store local (plano §6.3 e §6.8, decisão D4 de revisao.md): um
// arquivo JSON versionado no Git, carregado em memória, com busca por
// cosseno em força bruta. A interface `{ search, size, staleChunkIds }`
// permite trocá-lo por um banco vetorial (ex.: ChromaDB) se a base crescer.
// O módulo só lê e escreve o arquivo do índice; não abre conexão com banco.

const INDEX_VERSION = 1
const VECTOR_DECIMALS = 1e6
const DEFAULT_VECTOR_INDEX_PATH = fileURLToPath(
  new URL('./knowledge-index/vectors.json', import.meta.url),
)

class VectorIndexError extends Error {
  constructor(message) {
    super(message)
    this.name = 'VectorIndexError'
  }
}

function isFiniteVector(vector, dimensions) {
  return (
    Array.isArray(vector) &&
    vector.length === dimensions &&
    vector.every((value) => typeof value === 'number' && Number.isFinite(value))
  )
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== ''
}

function validateIndex(index) {
  if (!index || typeof index !== 'object' || Array.isArray(index)) {
    throw new VectorIndexError('The vector index must be an object')
  }
  if (index.version !== INDEX_VERSION) {
    throw new VectorIndexError(
      `Unsupported vector index version "${index.version}"`,
    )
  }
  if (!isNonEmptyString(index.model)) {
    throw new VectorIndexError('The vector index model is missing')
  }
  if (!Number.isSafeInteger(index.dimensions) || index.dimensions < 1) {
    throw new VectorIndexError('The vector index dimensions are invalid')
  }
  if (!Array.isArray(index.chunks)) {
    throw new VectorIndexError('The vector index chunks must be an array')
  }
  for (const chunk of index.chunks) {
    if (
      !chunk ||
      !isNonEmptyString(chunk.chunkId) ||
      !isNonEmptyString(chunk.docId) ||
      !isNonEmptyString(chunk.contentHash) ||
      !isFiniteVector(chunk.vector, index.dimensions)
    ) {
      throw new VectorIndexError(
        `Invalid vector index chunk "${chunk?.chunkId ?? ''}"`,
      )
    }
  }
}

function dot(left, right) {
  let sum = 0
  for (let position = 0; position < left.length; position += 1) {
    sum += left[position] * right[position]
  }
  return sum
}

function norm(vector) {
  return Math.sqrt(dot(vector, vector))
}

// Índice ausente (null) → store vazio. Índice malformado → VectorIndexError.
// Modelo ou dimensões diferentes da configuração → índice inteiro obsoleto.
// Trecho cujo contentHash não bate com a base atual → obsoleto, nunca
// devolvido pela busca (CA11.8).
function createVectorStore({ index, knowledge, model, dimensions }) {
  if (!Array.isArray(knowledge)) {
    throw new TypeError('knowledge must be an array')
  }
  const knowledgeByChunkId = new Map(
    knowledge.map((chunk) => [chunk.chunkId, chunk]),
  )

  let entries = []
  if (index !== null && index !== undefined) {
    validateIndex(index)
    if (index.model === model && index.dimensions === dimensions) {
      entries = index.chunks
        .filter(
          ({ chunkId, contentHash }) =>
            knowledgeByChunkId.get(chunkId)?.contentHash === contentHash,
        )
        .map(({ chunkId, vector }) => ({
          chunk: knowledgeByChunkId.get(chunkId),
          vector,
          norm: norm(vector),
        }))
        .filter((entry) => entry.norm > 0)
    }
  }

  const usableChunkIds = new Set(entries.map(({ chunk }) => chunk.chunkId))
  const staleChunkIds = knowledge
    .map(({ chunkId }) => chunkId)
    .filter((chunkId) => !usableChunkIds.has(chunkId))

  function search(vector, { limit = 5, minSimilarity = 0 } = {}) {
    if (entries.length === 0) return []
    if (!isFiniteVector(vector, dimensions)) {
      throw new VectorIndexError(
        `The query vector must have ${dimensions} finite dimensions`,
      )
    }
    const queryNorm = norm(vector)
    if (queryNorm === 0) return []

    return entries
      .map(({ chunk, vector: chunkVector, norm: chunkNorm }, position) => ({
        chunk,
        position,
        similarity: dot(vector, chunkVector) / (queryNorm * chunkNorm),
      }))
      .filter(({ similarity }) => similarity > 0 && similarity >= minSimilarity)
      .sort(
        (left, right) =>
          right.similarity - left.similarity || left.position - right.position,
      )
      .slice(0, limit)
      .map(({ chunk, similarity }) => ({ ...chunk, similarity }))
  }

  return {
    search,
    get size() {
      return entries.length
    },
    get staleChunkIds() {
      return [...staleChunkIds]
    },
  }
}

function loadVectorIndex(filePath = DEFAULT_VECTOR_INDEX_PATH, { fs } = {}) {
  const fileSystem = fs ?? nodeFs
  let source
  try {
    source = fileSystem.readFileSync(filePath, 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return null
    throw error
  }
  try {
    return JSON.parse(source)
  } catch {
    throw new VectorIndexError(`The vector index is not valid JSON`)
  }
}

function roundVector(vector) {
  return vector.map(
    (value) => Math.round(value * VECTOR_DECIMALS) / VECTOR_DECIMALS,
  )
}

// Escrita atômica: grava num arquivo temporário e renomeia, para que uma
// falha no meio nunca deixe um índice pela metade.
function writeVectorIndex(filePath, index, { fs } = {}) {
  const fileSystem = fs ?? nodeFs
  const rounded = {
    ...index,
    chunks: index.chunks.map((chunk) => ({
      ...chunk,
      vector: roundVector(chunk.vector),
    })),
  }
  const temporaryPath = `${filePath}.tmp`
  fileSystem.mkdirSync(dirname(filePath), { recursive: true })
  fileSystem.writeFileSync(temporaryPath, `${JSON.stringify(rounded)}\n`)
  fileSystem.renameSync(temporaryPath, filePath)
}

export {
  createVectorStore,
  DEFAULT_VECTOR_INDEX_PATH,
  INDEX_VERSION,
  loadVectorIndex,
  VectorIndexError,
  writeVectorIndex,
}
