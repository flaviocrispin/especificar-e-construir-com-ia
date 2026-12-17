import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readEmbeddingConfig } from '../src/features/agent/agentConfig.js'
import { createGeminiEmbedder } from '../src/features/agent/embedder.js'
import { createGeminiClient } from '../src/features/agent/geminiClient.js'
import { loadKnowledgeBase } from '../src/features/agent/knowledgeBase.js'
import {
  DEFAULT_VECTOR_INDEX_PATH,
  INDEX_VERSION,
  loadVectorIndex,
  writeVectorIndex,
} from '../src/features/agent/vectorStore.js'

// Ingestão da base de regras (plano §6.3), executada fora do servidor:
//
//   npm run agent:index          gera ou atualiza o índice (precisa da chave)
//   npm run agent:index:check    confere o índice sem rede (usado no CI)
//
// Só os trechos novos ou alterados (contentHash diferente) são enviados à
// API; os demais vetores são reaproveitados. Em qualquer falha, o índice
// existente é preservado.

const TASK_TYPE = 'RETRIEVAL_DOCUMENT'

function isCompatibleIndex(index, model, dimensions) {
  return (
    index &&
    index.version === INDEX_VERSION &&
    index.model === model &&
    index.dimensions === dimensions &&
    Array.isArray(index.chunks)
  )
}

async function buildAgentIndex({
  knowledge,
  existingIndex,
  embedder,
  model,
  dimensions,
  now = () => new Date(),
}) {
  const previous = new Map(
    isCompatibleIndex(existingIndex, model, dimensions)
      ? existingIndex.chunks.map((chunk) => [chunk.chunkId, chunk])
      : [],
  )

  const reused = []
  const toEmbed = []
  for (const chunk of knowledge) {
    const entry = previous.get(chunk.chunkId)
    if (
      entry?.contentHash === chunk.contentHash &&
      Array.isArray(entry.vector) &&
      entry.vector.length === dimensions
    ) {
      reused.push(chunk)
    } else {
      toEmbed.push(chunk)
    }
  }

  const vectors =
    toEmbed.length > 0
      ? await embedder.embedDocuments(
          toEmbed.map(({ embeddingText }) => embeddingText),
        )
      : []
  if (vectors.length !== toEmbed.length) {
    throw new Error('The embedder returned an unexpected number of vectors')
  }
  const newVectors = new Map(
    toEmbed.map((chunk, position) => [chunk.chunkId, vectors[position]]),
  )

  return {
    index: {
      version: INDEX_VERSION,
      model,
      dimensions,
      taskType: TASK_TYPE,
      createdAt: now().toISOString(),
      chunks: knowledge.map(({ chunkId, id, contentHash }) => ({
        chunkId,
        docId: id,
        contentHash,
        vector: newVectors.get(chunkId) ?? previous.get(chunkId).vector,
      })),
    },
    embeddedChunkIds: toEmbed.map(({ chunkId }) => chunkId),
    reusedChunkIds: reused.map(({ chunkId }) => chunkId),
  }
}

function checkAgentIndex({ knowledge, index, model, dimensions }) {
  if (!isCompatibleIndex(index, model, dimensions)) {
    return {
      ok: false,
      staleChunkIds: [],
      missingChunkIds: knowledge.map(({ chunkId }) => chunkId),
    }
  }

  const indexed = new Map(index.chunks.map((chunk) => [chunk.chunkId, chunk]))
  const knownChunkIds = new Set(knowledge.map(({ chunkId }) => chunkId))
  const staleChunkIds = []
  const missingChunkIds = []
  for (const { chunkId, contentHash } of knowledge) {
    const entry = indexed.get(chunkId)
    if (!entry) missingChunkIds.push(chunkId)
    else if (entry.contentHash !== contentHash) staleChunkIds.push(chunkId)
  }
  // Trechos que saíram da base também deixam o índice fora de sincronia.
  for (const chunkId of indexed.keys()) {
    if (!knownChunkIds.has(chunkId)) staleChunkIds.push(chunkId)
  }

  return {
    ok: staleChunkIds.length === 0 && missingChunkIds.length === 0,
    staleChunkIds,
    missingChunkIds,
  }
}

function readIndexOrNull(indexPath) {
  try {
    return loadVectorIndex(indexPath)
  } catch {
    return null
  }
}

async function runAgentIndexCli({
  argv = process.argv.slice(2),
  env = process.env,
  indexPath = DEFAULT_VECTOR_INDEX_PATH,
  knowledgeDirectory,
  fetch = globalThis.fetch,
  stdout = process.stdout,
  stderr = process.stderr,
  now,
} = {}) {
  const apiKey =
    typeof env.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : ''
  const redact = (value) =>
    apiKey ? String(value).split(apiKey).join('[redacted]') : String(value)

  try {
    const { embeddingModel, embeddingDimensions, chunkMaxChars } =
      readEmbeddingConfig(env)
    const knowledge = loadKnowledgeBase({
      ...(knowledgeDirectory ? { directory: knowledgeDirectory } : {}),
      chunkMaxChars,
    })

    if (argv.includes('--check')) {
      const result = checkAgentIndex({
        knowledge,
        index: readIndexOrNull(indexPath),
        model: embeddingModel,
        dimensions: embeddingDimensions,
      })
      if (result.ok) {
        stdout.write(
          `Índice vetorial em dia: ${knowledge.length} trechos (${embeddingModel}, ${embeddingDimensions} dimensões).\n`,
        )
        return 0
      }
      stderr.write(
        [
          'Índice vetorial fora de sincronia com a base de regras.',
          ...result.staleChunkIds.map((chunkId) => `  obsoleto: ${chunkId}`),
          ...result.missingChunkIds.map((chunkId) => `  ausente:  ${chunkId}`),
          'Rode "npm run agent:index" com a GEMINI_API_KEY no .env.',
          '',
        ].join('\n'),
      )
      return 1
    }

    if (!apiKey) {
      stderr.write(
        'GEMINI_API_KEY não configurada: coloque a chave do Google AI Studio no .env (auditTrace/.env ou src/backend/.env) e rode de novo. O índice existente não foi alterado.\n',
      )
      return 1
    }

    const embedder = createGeminiEmbedder({
      client: createGeminiClient({ apiKey, fetch }),
      model: embeddingModel,
      dimensions: embeddingDimensions,
    })
    const result = await buildAgentIndex({
      knowledge,
      existingIndex: readIndexOrNull(indexPath),
      embedder,
      model: embeddingModel,
      dimensions: embeddingDimensions,
      ...(now ? { now } : {}),
    })
    writeVectorIndex(indexPath, result.index)
    stdout.write(
      `Índice vetorial gerado em ${indexPath}: ${result.embeddedChunkIds.length} trechos novos ou alterados, ${result.reusedChunkIds.length} reaproveitados.\n`,
    )
    return 0
  } catch (error) {
    stderr.write(
      `Falha ao gerar o índice vetorial: ${redact(error?.message ?? error)}. O índice existente não foi alterado.\n`,
    )
    return 1
  }
}

const isMainModule =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMainModule) {
  process.exitCode = await runAgentIndexCli()
}

export { buildAgentIndex, checkAgentIndex, runAgentIndexCli }
