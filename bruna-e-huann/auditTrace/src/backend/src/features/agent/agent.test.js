import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadKnowledgeBase, retrieveKnowledge } from './index.js'

const KNOWLEDGE_DIRECTORY = fileURLToPath(
  new URL('./knowledge/', import.meta.url),
)

function withKnowledgeDirectory(run) {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'audittrace-agent-'))
  try {
    run(directory)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

function writeDocument(
  directory,
  filename,
  { id = 'R01', frontmatter = '', body = '## Conteúdo\nTexto de regra.' } = {},
) {
  const metadata =
    frontmatter ||
    `id: ${id}\ntitle: Regra ${id}\nkind: rule\nrefs: ["Política interna"]\nroute: /politicas-e-padroes`
  writeFileSync(
    path.join(directory, filename),
    `---\n${metadata}\n---\n\n${body}\n`,
  )
}

test('loads validated rules and ISO reference sections from the knowledge base', () => {
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })

  assert.deepEqual(
    [...new Set(knowledge.map(({ id }) => id))],
    ['R01', 'R02', 'R03', 'R04', 'ISO27001-REFERENCIAS'],
  )
  assert.ok(knowledge.length > 4)
  assert.ok(
    knowledge.every(
      ({ id, title, kind, refs, route, sectionTitle, text }) =>
        title &&
        (kind === 'rule' || id === 'ISO27001-REFERENCIAS') &&
        Array.isArray(refs) &&
        route === '/politicas-e-padroes' &&
        sectionTitle &&
        text.startsWith('## '),
    ),
  )

  const isoReference = knowledge.find(({ id }) => id === 'ISO27001-REFERENCIAS')
  assert.equal(isoReference.kind, 'reference')
  assert.match(isoReference.text, /A\.8\.15/)
  assert.match(isoReference.text, /sem vinculá-lo a uma regra específica/)

  const r02 = knowledge.find(
    ({ id, sectionTitle }) => id === 'R02' && sectionTitle === 'Comportamento',
  )
  assert.match(r02.text, /HTTP 409/)
})

test('rejects invalid frontmatter and duplicate document IDs', () => {
  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'invalid.md', {
      frontmatter:
        'id: R01\ntitle: Regra R01\nkind: unknown\nrefs: []\nroute: /politicas-e-padroes',
    })
    assert.throws(
      () => loadKnowledgeBase({ directory }),
      /invalid\.md: frontmatter field "kind" is invalid/,
    )
  })

  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'first.md', { id: 'R01' })
    writeDocument(directory, 'second.md', { id: 'R01' })
    assert.throws(
      () => loadKnowledgeBase({ directory }),
      /duplicate document id "R01"/,
    )
  })
})

test('rejects malformed or incomplete frontmatter and missing sections', () => {
  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'missing-field.md', {
      frontmatter: 'id: R01\ntitle: Regra R01\nkind: rule\nrefs: []',
    })
    assert.throws(
      () => loadKnowledgeBase({ directory }),
      /frontmatter field "route" is required/,
    )
  })

  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'no-section.md', { body: 'Texto sem seção.' })
    assert.throws(
      () => loadKnowledgeBase({ directory }),
      /must contain at least one "##" section/,
    )
  })
})

test('BM25 ranks relevant Portuguese sections and honors limit and minimum score', () => {
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  assert.equal(retrieveKnowledge(knowledge, 'R02')[0].id, 'R02')
  const results = retrieveKnowledge(
    knowledge,
    'Como funciona a segregação quando o solicitante tenta aprovar a própria compra?',
    { limit: 3 },
  )

  assert.equal(results.length, 3)
  assert.equal(results[0].id, 'R02')
  assert.equal(results[0].sectionTitle, 'Condição')
  assert.ok(results[0].score > results[1].score)
  assert.deepEqual(
    retrieveKnowledge(knowledge, 'termo inexistente xyzzynotfound'),
    [],
  )
  assert.deepEqual(
    retrieveKnowledge(knowledge, 'segregação', { minScore: 100 }),
    [],
  )
})

test('validates retriever inputs', () => {
  assert.throws(
    () => retrieveKnowledge([], ''),
    /query must be a non-empty string/,
  )
  assert.throws(
    () => retrieveKnowledge([], 'regra', { limit: 0 }),
    /limit must be a positive integer/,
  )
  assert.throws(
    () => retrieveKnowledge([], 'regra', { minScore: -1 }),
    /minScore must be a non-negative number/,
  )
})

// T39 — chunking com `chunkId`, `contentHash` e texto de embedding

function sha256Prefix(value) {
  return createHash('sha256').update(value).digest('hex').slice(0, 16)
}

test('each section gets a stable chunkId and a contentHash of its embedding text', () => {
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const chunkIds = knowledge.map(({ chunkId }) => chunkId)

  assert.equal(new Set(chunkIds).size, chunkIds.length)
  assert.ok(chunkIds.includes('R01#condicao'))
  assert.ok(chunkIds.includes('R02#evidencias'))
  assert.ok(chunkIds.includes('ISO27001-REFERENCIAS#controles-citados'))
  for (const chunk of knowledge) {
    assert.match(chunk.contentHash, /^[0-9a-f]{16}$/, chunk.chunkId)
    assert.equal(
      chunk.contentHash,
      sha256Prefix(chunk.embeddingText),
      chunk.chunkId,
    )
  }

  const reloaded = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  assert.deepEqual(
    reloaded.map(({ chunkId, contentHash }) => [chunkId, contentHash]),
    knowledge.map(({ chunkId, contentHash }) => [chunkId, contentHash]),
  )
})

test('embedding text prefixes the document id, title, section title and refs', () => {
  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'R01.md', {
      frontmatter:
        'id: R01\ntitle: Regra R01\nkind: rule\nrefs: ["A.5.3", "Política interna"]\nroute: /politicas-e-padroes',
      body: '## Condição de disparo\nTexto de regra.',
    })
    const [chunk] = loadKnowledgeBase({ directory })

    assert.equal(chunk.chunkId, 'R01#condicao-de-disparo')
    assert.equal(
      chunk.embeddingText,
      'R01 — Regra R01 › Condição de disparo\nReferências: A.5.3, Política interna\n\n## Condição de disparo\nTexto de regra.',
    )
    // Os campos que o controller e o validador já usam não mudam.
    assert.equal(chunk.id, 'R01')
    assert.equal(chunk.title, 'Regra R01')
    assert.equal(chunk.text, '## Condição de disparo\nTexto de regra.')
  })
})

test('sections longer than AGENT_CHUNK_MAX_CHARS are split by paragraph and keep the heading', () => {
  const paragraphs = ['primeiro', 'segundo', 'terceiro'].map(
    (name) => `Parágrafo ${name}: ${'conteúdo da regra '.repeat(8).trim()}.`,
  )
  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'R01.md', {
      body: `## Comportamento\n${paragraphs.join('\n\n')}`,
    })
    const chunks = loadKnowledgeBase({ directory, chunkMaxChars: 250 })

    assert.deepEqual(
      chunks.map(({ chunkId }) => chunkId),
      ['R01#comportamento', 'R01#comportamento-2', 'R01#comportamento-3'],
    )
    for (const [position, chunk] of chunks.entries()) {
      assert.ok(chunk.text.startsWith('## Comportamento\n'), chunk.chunkId)
      assert.ok(chunk.text.length <= 250, chunk.chunkId)
      assert.equal(chunk.sectionTitle, 'Comportamento')
      assert.ok(chunk.text.includes(paragraphs[position]), chunk.chunkId)
    }

    // Sem limite menor, a seção inteira continua sendo um trecho só.
    assert.equal(loadKnowledgeBase({ directory }).length, 1)
  })
})

test('changing a section text changes only its contentHash', () => {
  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'R01.md', {
      body: '## Objetivo\nTexto original.\n\n## Condição\nGatilho original.',
    })
    const before = loadKnowledgeBase({ directory })

    writeDocument(directory, 'R01.md', {
      body: '## Objetivo\nTexto original.\n\n## Condição\nGatilho revisado.',
    })
    const after = loadKnowledgeBase({ directory })

    assert.deepEqual(
      after.map(({ chunkId }) => chunkId),
      before.map(({ chunkId }) => chunkId),
    )
    assert.equal(after[0].contentHash, before[0].contentHash)
    assert.notEqual(after[1].contentHash, before[1].contentHash)
  })
})

// T45 — busca híbrida com fusão RRF e degradação para BM25

const MODEL = 'gemini-embedding-001'

function oneHot(dimensions, position) {
  const vector = new Array(dimensions).fill(0)
  vector[position] = 1
  return vector
}

// Um trecho por dimensão, mais uma dimensão "vazia" que não se parece com
// nenhum trecho. Assim o teste controla exatamente o lado vetorial.
async function createOneHotRetriever(knowledge, embedder, options = {}) {
  const { createVectorStore } = await import('./vectorStore.js')
  const { createHybridRetriever } = await import('./hybridRetriever.js')
  const dimensions = knowledge.length + 1
  const vectorStore = createVectorStore({
    index: {
      version: 1,
      model: MODEL,
      dimensions,
      taskType: 'RETRIEVAL_DOCUMENT',
      createdAt: '2026-12-17T12:00:00.000Z',
      chunks: knowledge.map((chunk, position) => ({
        chunkId: chunk.chunkId,
        docId: chunk.id,
        contentHash: chunk.contentHash,
        vector: oneHot(dimensions, position),
      })),
    },
    knowledge,
    model: MODEL,
    dimensions,
  })
  return {
    dimensions,
    retriever: createHybridRetriever({
      knowledge,
      vectorStore,
      embedder,
      minSimilarity: 0.55,
      ...options,
    }),
  }
}

function embedderReturning(createVector) {
  const calls = []
  return {
    calls,
    async embedDocuments() {
      throw new Error('embedDocuments is not used at query time')
    },
    async embedQuery(text, options) {
      calls.push({ text, options })
      return createVector(text, options)
    },
  }
}

test('hybrid retrieval finds a chunk that only matches by vector', async () => {
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const target = knowledge.findIndex(
    ({ chunkId }) => chunkId === 'R01#condicao',
  )
  const query = 'xyzzy plugh frobnicate'
  assert.deepEqual(retrieveKnowledge(knowledge, query), [])

  const { retriever, dimensions } = await createOneHotRetriever(
    knowledge,
    embedderReturning(() => oneHot(knowledge.length + 1, target)),
  )
  const result = await retriever.retrieve(query)

  assert.equal(dimensions, knowledge.length + 1)
  assert.equal(result.retrieval, 'hybrid')
  assert.deepEqual(
    result.chunks.map(({ chunkId }) => chunkId),
    ['R01#condicao'],
  )
  assert.equal(result.chunks[0].id, 'R01')
  assert.equal(result.chunks[0].title, knowledge[target].title)
})

test('hybrid retrieval keeps exact code matches from BM25 first (R03, A.5.19)', async () => {
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const r01Condition = knowledge.findIndex(
    ({ chunkId }) => chunkId === 'R01#condicao',
  )
  const { retriever } = await createOneHotRetriever(
    knowledge,
    embedderReturning(() => oneHot(knowledge.length + 1, r01Condition)),
  )

  for (const query of ['R03', 'A.5.19']) {
    const result = await retriever.retrieve(query)
    const lexical = retrieveKnowledge(knowledge, query)

    assert.equal(result.retrieval, 'hybrid', query)
    assert.ok(result.chunks.length <= 5, query)
    // Empate no RRF é desfeito a favor do BM25: o código exato vem primeiro.
    assert.equal(result.chunks[0].chunkId, lexical[0].chunkId, query)
    assert.ok(
      result.chunks.some(({ chunkId }) => chunkId === 'R01#condicao'),
      query,
    )
  }
})

test('RRF merges both rankings and returns at most five chunks', async () => {
  const { fuseRankings } = await import('./hybridRetriever.js')

  // a=1/61, b=1/62, c=1/63+1/61, d=1/62 → c, a, b (empate com d: BM25 antes).
  assert.deepEqual(fuseRankings(['a', 'b', 'c'], ['c', 'd'], { k: 60 }), [
    'c',
    'a',
    'b',
    'd',
  ])
  assert.deepEqual(
    fuseRankings(['a', 'b', 'c'], ['c', 'd'], { k: 60, limit: 2 }),
    ['c', 'a'],
  )
  assert.deepEqual(fuseRankings(['a', 'b', 'c', 'd', 'e', 'f', 'g'], ['h']), [
    'a',
    'h',
    'b',
    'c',
    'd',
  ])

  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const iso = knowledge.findIndex(({ id }) => id === 'ISO27001-REFERENCIAS')
  const { retriever } = await createOneHotRetriever(
    knowledge,
    embedderReturning(() => oneHot(knowledge.length + 1, iso)),
  )
  const result = await retriever.retrieve(
    'compra aprovação fornecedor risco avaliação evidência',
  )
  assert.ok(result.chunks.length > 0 && result.chunks.length <= 5)
  assert.ok(
    result.chunks.some(({ id }) => id === 'ISO27001-REFERENCIAS'),
    'the vector-only chunk enters the fused result',
  )
})

test('returns no chunks when neither BM25 nor vector passes the cut', async () => {
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const { retriever } = await createOneHotRetriever(
    knowledge,
    embedderReturning(() =>
      oneHot(knowledge.length + 1, knowledge.length /* dimensão vazia */),
    ),
  )

  const result = await retriever.retrieve('xyzzy plugh frobnicate')

  assert.equal(result.retrieval, 'hybrid')
  assert.deepEqual(result.chunks, [])
})

test('falls back to BM25 only and reports retrieval lexical when embedQuery fails or times out after 5 s', async () => {
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  const lexicalIds = retrieveKnowledge(knowledge, 'R01').map(
    ({ chunkId }) => chunkId,
  )

  // Erro qualquer no embedding.
  const failing = await createOneHotRetriever(
    knowledge,
    embedderReturning(() => {
      throw new Error('embedding offline')
    }),
  )
  const failed = await failing.retriever.retrieve('R01')
  assert.equal(failed.retrieval, 'lexical')
  assert.equal(failed.fallbackReason, 'embedding_error')
  assert.deepEqual(
    failed.chunks.map(({ chunkId }) => chunkId),
    lexicalIds,
  )

  // Demora: o embedding é abortado no prazo configurado (padrão 5 s).
  const hanging = embedderReturning(() => new Promise(() => {}))
  const slow = await createOneHotRetriever(knowledge, hanging, {
    embedTimeoutMs: 10,
  })
  const timedOut = await slow.retriever.retrieve('R01')
  assert.equal(timedOut.retrieval, 'lexical')
  assert.equal(timedOut.fallbackReason, 'embedding_timeout')
  assert.equal(hanging.calls[0].options.signal.aborted, true)
  assert.deepEqual(
    timedOut.chunks.map(({ chunkId }) => chunkId),
    lexicalIds,
  )

  // Cota do provedor: o erro volta junto para o controller iniciar o cooldown.
  const { ProviderQuotaError } = await import('./geminiClient.js')
  const quotaError = new ProviderQuotaError('quota', { retryAfterMs: 30_000 })
  const quota = await createOneHotRetriever(
    knowledge,
    embedderReturning(() => {
      throw quotaError
    }),
  )
  const limited = await quota.retriever.retrieve('R01')
  assert.equal(limited.retrieval, 'lexical')
  assert.equal(limited.fallbackReason, 'provider_quota')
  assert.equal(limited.error, quotaError)

  // Sem embedder (sem chave) ou sem índice: BM25 direto, sem tentar o vetor.
  const { createHybridRetriever } = await import('./hybridRetriever.js')
  const { createVectorStore } = await import('./vectorStore.js')
  const withoutKey = await createHybridRetriever({
    knowledge,
    vectorStore: createVectorStore({
      index: null,
      knowledge,
      model: MODEL,
      dimensions: 768,
    }),
    embedder: null,
  }).retrieve('R01')
  assert.equal(withoutKey.retrieval, 'lexical')
  assert.equal(withoutKey.fallbackReason, 'provider_not_configured')

  const unusedEmbedder = embedderReturning(() => oneHot(768, 0))
  const withoutIndex = await createHybridRetriever({
    knowledge,
    vectorStore: createVectorStore({
      index: null,
      knowledge,
      model: MODEL,
      dimensions: 768,
    }),
    embedder: unusedEmbedder,
  }).retrieve('R01')
  assert.equal(withoutIndex.retrieval, 'lexical')
  assert.equal(withoutIndex.fallbackReason, 'vector_index_unavailable')
  assert.equal(unusedEmbedder.calls.length, 0)
})
