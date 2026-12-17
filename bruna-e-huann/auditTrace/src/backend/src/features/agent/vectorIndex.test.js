import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadKnowledgeBase } from './index.js'

// Fase 10 (T44). Confere, sem rede, que o índice versionado corresponde à
// base de regras atual. Se este teste falhar depois de editar `knowledge/`,
// rode `npm run agent:index` com a GEMINI_API_KEY no `.env` (CA11.8).

const INDEX_PATH = fileURLToPath(
  new URL('./knowledge-index/vectors.json', import.meta.url),
)

test('the committed vector index matches the knowledge base, model and dimensions', async () => {
  assert.ok(
    existsSync(INDEX_PATH),
    'knowledge-index/vectors.json is missing: run "npm run agent:index" with GEMINI_API_KEY',
  )

  const { loadVectorIndex } = await import('./vectorStore.js')
  const { checkAgentIndex } =
    await import('../../../scripts/buildAgentIndex.js')
  const index = loadVectorIndex(INDEX_PATH)

  assert.deepEqual(Object.keys(index).sort(), [
    'chunks',
    'createdAt',
    'dimensions',
    'model',
    'taskType',
    'version',
  ])
  assert.equal(index.version, 1)
  assert.equal(index.model, 'gemini-embedding-001')
  assert.equal(index.dimensions, 768)
  assert.equal(index.taskType, 'RETRIEVAL_DOCUMENT')
  for (const chunk of index.chunks) {
    assert.deepEqual(Object.keys(chunk).sort(), [
      'chunkId',
      'contentHash',
      'docId',
      'vector',
    ])
    assert.equal(chunk.vector.length, 768)
  }

  const result = checkAgentIndex({
    knowledge: loadKnowledgeBase(),
    index,
    model: 'gemini-embedding-001',
    dimensions: 768,
  })
  assert.deepEqual(
    result,
    { ok: true, staleChunkIds: [], missingChunkIds: [] },
    'the vector index is stale: run "npm run agent:index" with GEMINI_API_KEY',
  )
})
