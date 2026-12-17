import { createHash } from 'node:crypto'

// Embeddings da base e das perguntas (plano §6.3 e §6.4). Os dois embedders
// expõem a mesma interface `{ embedDocuments, embedQuery }` e devolvem
// vetores com norma L2 = 1, para que a similaridade de cosseno seja um
// produto escalar. Abaixo de 3.072 dimensões, o gemini-embedding-001 não
// devolve vetores normalizados.

const MAX_BATCH_SIZE = 100

function normalizeVector(values, dimensions) {
  if (
    !Array.isArray(values) ||
    values.length === 0 ||
    values.some((value) => typeof value !== 'number' || !Number.isFinite(value))
  ) {
    throw new TypeError('The embedding must be an array of finite numbers')
  }
  if (dimensions !== undefined && values.length !== dimensions) {
    throw new TypeError(
      `The embedding has ${values.length} dimensions; expected ${dimensions}`,
    )
  }
  const norm = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0))
  if (norm === 0) throw new TypeError('The embedding cannot be a zero vector')
  return values.map((value) => value / norm)
}

function createGeminiEmbedder({
  client,
  model = 'gemini-embedding-001',
  dimensions = 768,
  batchSize = MAX_BATCH_SIZE,
} = {}) {
  if (!client) throw new TypeError('client is required')

  function buildRequest(text, taskType) {
    return {
      model: `models/${model}`,
      content: { parts: [{ text }] },
      taskType,
      outputDimensionality: dimensions,
    }
  }

  return {
    async embedDocuments(texts, { signal } = {}) {
      if (!Array.isArray(texts) || texts.some((t) => typeof t !== 'string')) {
        throw new TypeError('texts must be an array of strings')
      }
      const vectors = []
      for (let start = 0; start < texts.length; start += batchSize) {
        const batch = texts.slice(start, start + batchSize)
        const response = await client.batchEmbedContents(
          model,
          {
            requests: batch.map((text) =>
              buildRequest(text, 'RETRIEVAL_DOCUMENT'),
            ),
          },
          { signal },
        )
        const embeddings = response?.embeddings
        if (!Array.isArray(embeddings) || embeddings.length !== batch.length) {
          throw new TypeError('Gemini returned an unexpected embedding batch')
        }
        for (const embedding of embeddings) {
          vectors.push(normalizeVector(embedding?.values, dimensions))
        }
      }
      return vectors
    },

    async embedQuery(text, { signal } = {}) {
      if (typeof text !== 'string' || text.trim() === '') {
        throw new TypeError('text must be a non-empty string')
      }
      const response = await client.embedContent(
        model,
        buildRequest(text, 'RETRIEVAL_QUERY'),
        { signal },
      )
      return normalizeVector(response?.embedding?.values, dimensions)
    },
  }
}

function tokenize(text) {
  return (
    text
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLocaleLowerCase('pt-BR')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  )
}

// Embedder sem rede, para testes e diagnóstico: "hashing trick" sobre as
// palavras do texto. Textos iguais geram vetores iguais, e textos com
// palavras em comum geram vetores parecidos. Não substitui o Gemini.
function createDeterministicEmbedder({ dimensions = 768 } = {}) {
  if (!Number.isInteger(dimensions) || dimensions < 1) {
    throw new TypeError('dimensions must be a positive integer')
  }

  function embed(text) {
    const vector = new Array(dimensions).fill(0)
    for (const token of tokenize(String(text))) {
      const digest = createHash('sha256').update(token).digest()
      const position = digest.readUInt32BE(0) % dimensions
      vector[position] += digest[4] % 2 === 0 ? 1 : -1
    }
    if (vector.every((value) => value === 0)) vector[0] = 1
    return normalizeVector(vector)
  }

  return {
    async embedDocuments(texts) {
      return texts.map(embed)
    },
    async embedQuery(text) {
      return embed(text)
    },
  }
}

export { createDeterministicEmbedder, createGeminiEmbedder, normalizeVector }
