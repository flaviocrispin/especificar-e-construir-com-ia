import assert from 'node:assert/strict'
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadKnowledgeBase } from './index.js'

// Fase 10 (T42 e T43). Sem rede: os vetores são "one-hot" (um trecho por
// dimensão) e o embedder é um espião local. Os módulos novos são importados
// dentro de cada teste.

const KNOWLEDGE_DIRECTORY = fileURLToPath(
  new URL('./knowledge/', import.meta.url),
)
const MODEL = 'gemini-embedding-001'
const DIMENSIONS = 768
const CREATED_AT = '2026-12-17T12:00:00.000Z'

function loadVectorStoreModule() {
  return import('./vectorStore.js')
}

function loadIndexScript() {
  return import('../../../scripts/buildAgentIndex.js')
}

function oneHot(dimensions, position, value = 1) {
  const vector = new Array(dimensions).fill(0)
  vector[position] = value
  return vector
}

function buildOneHotIndex(
  knowledge,
  { model = MODEL, dimensions = DIMENSIONS, chunks = knowledge } = {},
) {
  return {
    version: 1,
    model,
    dimensions,
    taskType: 'RETRIEVAL_DOCUMENT',
    createdAt: CREATED_AT,
    chunks: chunks.map((chunk) => ({
      chunkId: chunk.chunkId,
      docId: chunk.id,
      contentHash: chunk.contentHash,
      vector: oneHot(dimensions, knowledge.indexOf(chunk)),
    })),
  }
}

function withTemporaryDirectory(run) {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'audittrace-index-'))
  return Promise.resolve()
    .then(() => run(directory))
    .finally(() => rmSync(directory, { recursive: true, force: true }))
}

function createOutput() {
  let text = ''
  return {
    write(chunk) {
      text += String(chunk)
      return true
    },
    get text() {
      return text
    },
  }
}

function failingFetch() {
  failingFetch.calls += 1
  throw new Error('network disabled in tests')
}
failingFetch.calls = 0

// T42 — vector store em disco

test('loads a valid index, rejects a malformed one and treats a different model or dimensions as fully stale', async () => {
  const { createVectorStore } = await loadVectorStoreModule()
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const index = buildOneHotIndex(knowledge)

  const store = createVectorStore({
    index,
    knowledge,
    model: MODEL,
    dimensions: DIMENSIONS,
  })
  assert.equal(store.size, knowledge.length)
  assert.deepEqual(store.staleChunkIds, [])

  const malformedIndexes = [
    { ...index, version: 2 },
    { ...index, chunks: 'not-an-array' },
    {
      ...index,
      chunks: [{ ...index.chunks[0], vector: [1, 0, 0] }],
    },
    {
      ...index,
      chunks: [
        { ...index.chunks[0], vector: oneHot(DIMENSIONS, 0, Number.NaN) },
      ],
    },
    { ...index, chunks: [{ ...index.chunks[0], chunkId: '' }] },
  ]
  for (const [position, malformed] of malformedIndexes.entries()) {
    assert.throws(
      () =>
        createVectorStore({
          index: malformed,
          knowledge,
          model: MODEL,
          dimensions: DIMENSIONS,
        }),
      { name: 'VectorIndexError' },
      `malformed index ${position}`,
    )
  }

  // Modelo ou dimensão diferentes não derrubam o boot: o índice inteiro
  // fica obsoleto e a busca segue só com BM25 (plano §6.8).
  const otherModel = createVectorStore({
    index: buildOneHotIndex(knowledge, { model: 'other-embedding-model' }),
    knowledge,
    model: MODEL,
    dimensions: DIMENSIONS,
  })
  const otherDimensions = createVectorStore({
    index: buildOneHotIndex(knowledge, { dimensions: 1536 }),
    knowledge,
    model: MODEL,
    dimensions: DIMENSIONS,
  })
  for (const staleStore of [otherModel, otherDimensions]) {
    assert.equal(staleStore.size, 0)
    assert.equal(staleStore.staleChunkIds.length, knowledge.length)
    assert.deepEqual(staleStore.search(oneHot(DIMENSIONS, 0)), [])
  }
})

test('search returns chunks by cosine similarity above minSimilarity, best first, honoring limit', async () => {
  const { createVectorStore } = await loadVectorStoreModule()
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const store = createVectorStore({
    index: buildOneHotIndex(knowledge),
    knowledge,
    model: MODEL,
    dimensions: DIMENSIONS,
  })
  const first = 2
  const second = 5
  const query = new Array(DIMENSIONS).fill(0)
  query[first] = 2 / Math.sqrt(5)
  query[second] = 1 / Math.sqrt(5)

  const both = store.search(query, { limit: 5, minSimilarity: 0.4 })
  assert.deepEqual(
    both.map(({ chunkId }) => chunkId),
    [knowledge[first].chunkId, knowledge[second].chunkId],
  )
  assert.ok(Math.abs(both[0].similarity - 2 / Math.sqrt(5)) < 1e-9)
  assert.ok(Math.abs(both[1].similarity - 1 / Math.sqrt(5)) < 1e-9)
  // Os itens devolvidos são os trechos da base, com a similaridade.
  assert.equal(both[0].text, knowledge[first].text)
  assert.equal(both[0].title, knowledge[first].title)

  assert.deepEqual(
    store
      .search(query, { limit: 5, minSimilarity: 0.5 })
      .map(({ chunkId }) => chunkId),
    [knowledge[first].chunkId],
  )
  assert.deepEqual(
    store
      .search(query, { limit: 1, minSimilarity: 0 })
      .map(({ chunkId }) => chunkId),
    [knowledge[first].chunkId],
  )
})

test('chunks whose contentHash differs from the knowledge base are reported as stale and never returned', async () => {
  const { createVectorStore } = await loadVectorStoreModule()
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const stalePosition = knowledge.findIndex(
    ({ chunkId }) => chunkId === 'R01#condicao',
  )
  const missingPosition = knowledge.findIndex(
    ({ id }) => id === 'ISO27001-REFERENCIAS',
  )
  assert.ok(stalePosition >= 0 && missingPosition >= 0)

  const index = buildOneHotIndex(knowledge)
  index.chunks[stalePosition] = {
    ...index.chunks[stalePosition],
    contentHash: 'ffffffffffffffff',
  }
  index.chunks.splice(missingPosition, 1)

  const store = createVectorStore({
    index,
    knowledge,
    model: MODEL,
    dimensions: DIMENSIONS,
  })

  assert.deepEqual([...store.staleChunkIds].sort(), [
    knowledge[missingPosition].chunkId,
    'R01#condicao',
  ])
  assert.equal(store.size, knowledge.length - 2)
  assert.deepEqual(
    store.search(oneHot(DIMENSIONS, stalePosition), { minSimilarity: 0.1 }),
    [],
  )
})

test('a missing index file yields an empty store and lexical-only mode instead of throwing', async () => {
  const { createVectorStore, loadVectorIndex } = await loadVectorStoreModule()
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })

  await withTemporaryDirectory((directory) => {
    const missingPath = path.join(directory, 'vectors.json')
    assert.equal(loadVectorIndex(missingPath), null)

    const store = createVectorStore({
      index: null,
      knowledge,
      model: MODEL,
      dimensions: DIMENSIONS,
    })
    assert.equal(store.size, 0)
    assert.equal(store.staleChunkIds.length, knowledge.length)
    assert.deepEqual(store.search(oneHot(DIMENSIONS, 0)), [])

    // Arquivo presente, mas corrompido, é erro de configuração explícito.
    writeFileSync(missingPath, '{ not json')
    assert.throws(() => loadVectorIndex(missingPath), {
      name: 'VectorIndexError',
    })
  })
})

test('writeIndex writes atomically through a temporary file', async () => {
  const { writeVectorIndex } = await loadVectorStoreModule()
  const index = {
    version: 1,
    model: MODEL,
    dimensions: 2,
    taskType: 'RETRIEVAL_DOCUMENT',
    createdAt: CREATED_AT,
    chunks: [
      {
        chunkId: 'R01#objetivo',
        docId: 'R01',
        contentHash: '0123456789abcdef',
        vector: [0.1234567891, 0.9876543219],
      },
    ],
  }

  // Ordem das operações com um `fs` espião.
  const operations = []
  const spyFs = {
    mkdirSync(directory) {
      operations.push(['mkdir', directory])
    },
    writeFileSync(filePath) {
      operations.push(['write', filePath])
    },
    renameSync(from, to) {
      operations.push(['rename', from, to])
    },
  }
  const target = path.join('index-dir', 'vectors.json')
  writeVectorIndex(target, index, { fs: spyFs })
  assert.deepEqual(operations, [
    ['mkdir', 'index-dir'],
    ['write', `${target}.tmp`],
    ['rename', `${target}.tmp`, target],
  ])

  // No disco de verdade: sem arquivo temporário sobrando e vetores com 6 casas.
  await withTemporaryDirectory((directory) => {
    const filePath = path.join(directory, 'nested', 'vectors.json')
    writeVectorIndex(filePath, index)
    assert.deepEqual(readdirSync(path.dirname(filePath)), ['vectors.json'])
    const written = JSON.parse(readFileSync(filePath, 'utf8'))
    assert.deepEqual(written.chunks[0].vector, [0.123457, 0.987654])
    assert.equal(written.model, MODEL)
  })
})

// T43 — script de ingestão `agent:index` e modo `--check`

test('agent:index embeds only new or changed chunks and reuses unchanged vectors', async () => {
  const { buildAgentIndex } = await loadIndexScript()
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const dimensions = knowledge.length
  const reused = knowledge.slice(0, 3)
  const changed = knowledge[3]
  const existingIndex = buildOneHotIndex(knowledge, {
    dimensions,
    chunks: [...reused, changed],
  })
  existingIndex.chunks[3].contentHash = '0000000000000000'

  const embeddedTexts = []
  const embedder = {
    async embedDocuments(texts) {
      embeddedTexts.push(...texts)
      return texts.map((_, position) => oneHot(dimensions, position))
    },
    async embedQuery() {
      throw new Error('embedQuery is not used by the index script')
    },
  }

  const result = await buildAgentIndex({
    knowledge,
    existingIndex,
    embedder,
    model: MODEL,
    dimensions,
    now: () => new Date(CREATED_AT),
  })

  const expectedEmbedded = knowledge.slice(3)
  assert.deepEqual(
    result.reusedChunkIds,
    reused.map(({ chunkId }) => chunkId),
  )
  assert.deepEqual(
    result.embeddedChunkIds,
    expectedEmbedded.map(({ chunkId }) => chunkId),
  )
  assert.deepEqual(
    embeddedTexts,
    expectedEmbedded.map(({ embeddingText }) => embeddingText),
  )
  assert.equal(result.index.version, 1)
  assert.equal(result.index.model, MODEL)
  assert.equal(result.index.dimensions, dimensions)
  assert.equal(result.index.taskType, 'RETRIEVAL_DOCUMENT')
  assert.equal(result.index.createdAt, CREATED_AT)
  assert.deepEqual(
    result.index.chunks.map(({ chunkId }) => chunkId),
    knowledge.map(({ chunkId }) => chunkId),
  )
  assert.deepEqual(
    result.index.chunks.slice(0, 3).map(({ vector }) => vector),
    existingIndex.chunks.slice(0, 3).map(({ vector }) => vector),
  )

  // Com outro modelo, nada é reaproveitado.
  embeddedTexts.length = 0
  const otherModel = await buildAgentIndex({
    knowledge,
    existingIndex: { ...existingIndex, model: 'other-embedding-model' },
    embedder,
    model: MODEL,
    dimensions,
    now: () => new Date(CREATED_AT),
  })
  assert.deepEqual(otherModel.reusedChunkIds, [])
  assert.equal(embeddedTexts.length, knowledge.length)
})

test('agent:index without GEMINI_API_KEY exits with a clear message and keeps the existing index', async () => {
  const { runAgentIndexCli } = await loadIndexScript()

  await withTemporaryDirectory(async (directory) => {
    const indexPath = path.join(directory, 'vectors.json')
    writeFileSync(indexPath, 'EXISTING')

    const stdout = createOutput()
    const stderr = createOutput()
    failingFetch.calls = 0
    const exitCode = await runAgentIndexCli({
      argv: [],
      env: {},
      indexPath,
      knowledgeDirectory: KNOWLEDGE_DIRECTORY,
      fetch: failingFetch,
      stdout,
      stderr,
    })
    assert.equal(exitCode, 1)
    assert.match(stderr.text, /GEMINI_API_KEY/)
    assert.equal(readFileSync(indexPath, 'utf8'), 'EXISTING')
    assert.equal(failingFetch.calls, 0)

    // Com chave, mas com a API falhando, o índice também é preservado
    // e a chave não aparece na saída.
    const apiKey = 'test-secret-key-0000'
    const failedStderr = createOutput()
    const failedExit = await runAgentIndexCli({
      argv: [],
      env: { GEMINI_API_KEY: apiKey },
      indexPath,
      knowledgeDirectory: KNOWLEDGE_DIRECTORY,
      fetch: failingFetch,
      stdout: createOutput(),
      stderr: failedStderr,
    })
    assert.equal(failedExit, 1)
    assert.equal(readFileSync(indexPath, 'utf8'), 'EXISTING')
    assert.equal(failedStderr.text.includes(apiKey), false)
    assert.equal(
      readdirSync(directory).some((name) => name.endsWith('.tmp')),
      false,
    )
  })
})

test('agent:index --check exits 1 listing stale and missing chunkIds without network', async () => {
  const { checkAgentIndex, runAgentIndexCli } = await loadIndexScript()
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const freshIndex = buildOneHotIndex(knowledge)

  assert.deepEqual(
    checkAgentIndex({
      knowledge,
      index: freshIndex,
      model: MODEL,
      dimensions: DIMENSIONS,
    }),
    { ok: true, staleChunkIds: [], missingChunkIds: [] },
  )

  const staleIndex = structuredClone(freshIndex)
  const stale = staleIndex.chunks.find(
    ({ chunkId }) => chunkId === 'R01#condicao',
  )
  stale.contentHash = 'ffffffffffffffff'
  const missingChunkId = staleIndex.chunks.at(-1).chunkId
  staleIndex.chunks.pop()

  assert.deepEqual(
    checkAgentIndex({
      knowledge,
      index: staleIndex,
      model: MODEL,
      dimensions: DIMENSIONS,
    }),
    {
      ok: false,
      staleChunkIds: ['R01#condicao'],
      missingChunkIds: [missingChunkId],
    },
  )

  await withTemporaryDirectory(async (directory) => {
    const indexPath = path.join(directory, 'vectors.json')
    failingFetch.calls = 0

    writeFileSync(indexPath, JSON.stringify(staleIndex))
    const staleOutput = createOutput()
    const staleExit = await runAgentIndexCli({
      argv: ['--check'],
      env: {},
      indexPath,
      knowledgeDirectory: KNOWLEDGE_DIRECTORY,
      fetch: failingFetch,
      stdout: staleOutput,
      stderr: staleOutput,
    })
    assert.equal(staleExit, 1)
    assert.match(staleOutput.text, /R01#condicao/)
    assert.ok(staleOutput.text.includes(missingChunkId))

    writeFileSync(indexPath, JSON.stringify(freshIndex))
    const freshExit = await runAgentIndexCli({
      argv: ['--check'],
      env: {},
      indexPath,
      knowledgeDirectory: KNOWLEDGE_DIRECTORY,
      fetch: failingFetch,
      stdout: createOutput(),
      stderr: createOutput(),
    })
    assert.equal(freshExit, 0)
    assert.equal(failingFetch.calls, 0)
    assert.equal(existsSync(`${indexPath}.tmp`), false)
  })
})

test('agent:index is available from the backend and the monorepo root', () => {
  const backendPackage = JSON.parse(
    readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'),
  )
  const rootPackage = JSON.parse(
    readFileSync(
      new URL('../../../../../package.json', import.meta.url),
      'utf8',
    ),
  )

  assert.match(
    backendPackage.scripts['agent:index'] ?? '',
    /scripts\/buildAgentIndex\.js/,
  )
  assert.match(
    backendPackage.scripts['agent:index'] ?? '',
    /--env-file-if-exists=\.\.\/\.\.\/\.env/,
  )
  assert.match(
    rootPackage.scripts['agent:index'] ?? '',
    /agent:index --workspace=@audittrace\/backend/,
  )
})
