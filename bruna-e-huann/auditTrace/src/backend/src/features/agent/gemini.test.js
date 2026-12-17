import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DEFAULT_REFUSAL, validateGeneratedResponse } from './index.js'

// Fase 10 (T40, T41 e T47). Nenhum teste usa rede: o `fetch` e o cliente
// são falsos e as respostas do Gemini vêm de fixtures gravadas, sem chave.
// Os módulos novos são importados dentro de cada teste para que a ausência
// de um deles derrube só os testes que dependem dele.

const API_KEY = 'test-secret-key-0000'
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'

const retrievedChunks = [
  {
    id: 'R02',
    title: 'Segregação de funções',
    route: '/politicas-e-padroes',
    refs: ['A.5.3'],
    text: '## Comportamento\nA autoaprovação é bloqueada.',
  },
]

function loadGeminiClient() {
  return import('./geminiClient.js')
}

function loadEmbedder() {
  return import('./embedder.js')
}

function loadGeminiLlmAdapter() {
  return import('./geminiLlmAdapter.js')
}

function fixture(name) {
  return JSON.parse(
    readFileSync(
      new URL(`./fixtures/gemini/${name}.json`, import.meta.url),
      'utf8',
    ),
  )
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// `responses` aceita `{ status, body }`, um `Error` (falha de rede) ou uma
// função `(url, options) => Response`.
function createFakeFetch(responses) {
  const calls = []
  async function fakeFetch(url, options = {}) {
    calls.push({ url: String(url), options })
    const next = responses.shift()
    if (next instanceof Error) throw next
    if (typeof next === 'function') return next(url, options)
    return jsonResponse(next?.body ?? {}, next?.status ?? 200)
  }
  fakeFetch.calls = calls
  return fakeFetch
}

function collectErrorText(error) {
  const parts = []
  let current = error
  const seen = new Set()
  while (current && !seen.has(current)) {
    seen.add(current)
    parts.push(String(current), String(current.message), String(current.stack))
    if (typeof current === 'object') {
      for (const name of Object.getOwnPropertyNames(current)) {
        try {
          parts.push(JSON.stringify(current[name]))
        } catch {
          parts.push(String(current[name]))
        }
      }
    }
    current = current.cause
  }
  return parts.join('\n')
}

function vectorNorm(vector) {
  return Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0))
}

// T40 — cliente HTTP do Gemini e classificação de erros

test('sends the key only in the x-goog-api-key header, never in the URL', async () => {
  const { createGeminiClient } = await loadGeminiClient()
  const fakeFetch = createFakeFetch([
    { body: fixture('generate-success') },
    { body: { embeddings: [] } },
    { body: { embedding: { values: [1, 0] } } },
  ])
  const client = createGeminiClient({ apiKey: API_KEY, fetch: fakeFetch })

  const body = { contents: [{ role: 'user', parts: [{ text: 'Oi' }] }] }
  const result = await client.generateContent('gemini-test', body)
  await client.batchEmbedContents('gemini-embedding-001', { requests: [] })
  await client.embedContent('gemini-embedding-001', { content: { parts: [] } })

  assert.deepEqual(result, fixture('generate-success'))
  assert.deepEqual(
    fakeFetch.calls.map(({ url }) => url),
    [
      `${BASE_URL}/models/gemini-test:generateContent`,
      `${BASE_URL}/models/gemini-embedding-001:batchEmbedContents`,
      `${BASE_URL}/models/gemini-embedding-001:embedContent`,
    ],
  )
  for (const { url, options } of fakeFetch.calls) {
    const headers = new Headers(options.headers)
    assert.equal(url.includes(API_KEY), false)
    assert.equal(options.method, 'POST')
    assert.equal(headers.get('x-goog-api-key'), API_KEY)
    assert.match(headers.get('content-type'), /application\/json/)
    assert.equal(String(options.body).includes(API_KEY), false)
  }
  assert.deepEqual(JSON.parse(fakeFetch.calls[0].options.body), body)
})

test('maps 429 RESOURCE_EXHAUSTED to ProviderQuotaError with retryAfterMs from RetryInfo', async () => {
  const { createGeminiClient, ProviderQuotaError } = await loadGeminiClient()
  const client = createGeminiClient({
    apiKey: API_KEY,
    fetch: createFakeFetch([
      { status: 429, body: fixture('quota-exhausted') },
      { status: 429, body: fixture('quota-exhausted-no-retry') },
    ]),
  })

  await assert.rejects(client.generateContent('gemini-test', {}), (error) => {
    assert.ok(error instanceof ProviderQuotaError)
    assert.equal(error.name, 'ProviderQuotaError')
    assert.equal(error.retryAfterMs, 37_000)
    return true
  })
  // Sem RetryInfo, o padrão do plano §6.6 é 60 s.
  await assert.rejects(client.generateContent('gemini-test', {}), {
    name: 'ProviderQuotaError',
    retryAfterMs: 60_000,
  })
})

test('maps API_KEY_INVALID, 401, 403 and unknown model 404 to ProviderAuthError', async () => {
  const { createGeminiClient, ProviderAuthError } = await loadGeminiClient()
  const client = createGeminiClient({
    apiKey: API_KEY,
    fetch: createFakeFetch([
      { status: 400, body: fixture('api-key-invalid') },
      {
        status: 401,
        body: { error: { code: 401, status: 'UNAUTHENTICATED' } },
      },
      {
        status: 403,
        body: { error: { code: 403, status: 'PERMISSION_DENIED' } },
      },
      {
        status: 404,
        body: {
          error: {
            code: 404,
            message: 'models/gemini-inexistente is not found',
            status: 'NOT_FOUND',
          },
        },
      },
    ]),
  })

  for (let attempt = 0; attempt < 4; attempt += 1) {
    await assert.rejects(client.generateContent('gemini-test', {}), (error) => {
      assert.ok(error instanceof ProviderAuthError, `attempt ${attempt}`)
      assert.equal(error.name, 'ProviderAuthError')
      return true
    })
  }
})

test('maps 500, 503 and network failures to ProviderTransientError', async () => {
  const { createGeminiClient, ProviderTransientError } =
    await loadGeminiClient()
  const client = createGeminiClient({
    apiKey: API_KEY,
    fetch: createFakeFetch([
      { status: 500, body: { error: { code: 500, status: 'INTERNAL' } } },
      { status: 503, body: fixture('unavailable') },
      new TypeError('fetch failed'),
    ]),
  })

  const statuses = []
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await assert.rejects(client.generateContent('gemini-test', {}), (error) => {
      assert.ok(error instanceof ProviderTransientError, `attempt ${attempt}`)
      assert.equal(error.name, 'ProviderTransientError')
      statuses.push(error.status ?? null)
      return true
    })
  }
  assert.deepEqual(statuses, [500, 503, null])
})

test('propagates AbortSignal as AbortError', async () => {
  const { createGeminiClient } = await loadGeminiClient()
  const controller = new AbortController()
  const fakeFetch = createFakeFetch([
    (_url, options) => {
      if (options.signal?.aborted) {
        throw new DOMException('The operation was aborted.', 'AbortError')
      }
      return jsonResponse(fixture('generate-success'))
    },
  ])
  const client = createGeminiClient({ apiKey: API_KEY, fetch: fakeFetch })

  controller.abort()
  await assert.rejects(
    client.generateContent('gemini-test', {}, { signal: controller.signal }),
    { name: 'AbortError' },
  )
  assert.equal(fakeFetch.calls[0].options.signal, controller.signal)
})

test('error messages and causes never contain the API key', async () => {
  const { createGeminiClient } = await loadGeminiClient()
  const leakingBody = fixture('api-key-invalid')
  leakingBody.error.message = `API key ${API_KEY} not valid.`
  const client = createGeminiClient({
    apiKey: API_KEY,
    fetch: createFakeFetch([
      new TypeError(`request failed with header x-goog-api-key: ${API_KEY}`),
      { status: 400, body: leakingBody },
      { status: 429, body: fixture('quota-exhausted') },
    ]),
  })

  for (let attempt = 0; attempt < 3; attempt += 1) {
    await assert.rejects(client.generateContent('gemini-test', {}), (error) => {
      assert.equal(
        collectErrorText(error).includes(API_KEY),
        false,
        `attempt ${attempt}`,
      )
      return true
    })
  }
})

// T41 — embedder Gemini e embedder determinístico de teste

test('embedDocuments uses batchEmbedContents with RETRIEVAL_DOCUMENT in batches of at most 100', async () => {
  const { createGeminiEmbedder } = await loadEmbedder()
  const calls = []
  const client = {
    async batchEmbedContents(model, body, options) {
      calls.push({ model, body, options })
      return {
        embeddings: body.requests.map(({ content }) => ({
          values: [1, Number(content.parts[0].text.slice(5)), 0],
        })),
      }
    },
  }
  const embedder = createGeminiEmbedder({
    client,
    model: 'gemini-embedding-001',
    dimensions: 3,
  })
  const texts = Array.from({ length: 250 }, (_, index) => `text-${index}`)

  const vectors = await embedder.embedDocuments(texts)

  assert.deepEqual(
    calls.map(({ body }) => body.requests.length),
    [100, 100, 50],
  )
  assert.ok(calls.every(({ model }) => model === 'gemini-embedding-001'))
  assert.deepEqual(calls[0].body.requests[0], {
    model: 'models/gemini-embedding-001',
    content: { parts: [{ text: 'text-0' }] },
    taskType: 'RETRIEVAL_DOCUMENT',
    outputDimensionality: 3,
  })
  assert.equal(vectors.length, 250)
  for (const [index, vector] of vectors.entries()) {
    const norm = Math.sqrt(1 + index * index)
    assert.ok(Math.abs(vector[0] - 1 / norm) < 1e-9, `vector ${index}`)
    assert.ok(Math.abs(vector[1] - index / norm) < 1e-9, `vector ${index}`)
  }
})

test('embedQuery uses RETRIEVAL_QUERY and the configured outputDimensionality', async () => {
  const { createGeminiEmbedder } = await loadEmbedder()
  const calls = []
  const client = {
    async embedContent(model, body, options) {
      calls.push({ model, body, options })
      return { embedding: { values: [3, 4, 0] } }
    },
  }
  const embedder = createGeminiEmbedder({
    client,
    model: 'gemini-embedding-001',
    dimensions: 3,
  })
  const controller = new AbortController()

  const vector = await embedder.embedQuery('Quem aprova a compra?', {
    signal: controller.signal,
  })

  assert.equal(calls.length, 1)
  assert.equal(calls[0].model, 'gemini-embedding-001')
  assert.deepEqual(calls[0].body, {
    model: 'models/gemini-embedding-001',
    content: { parts: [{ text: 'Quem aprova a compra?' }] },
    taskType: 'RETRIEVAL_QUERY',
    outputDimensionality: 3,
  })
  assert.equal(calls[0].options.signal, controller.signal)
  assert.deepEqual(vector, [0.6, 0.8, 0])
})

test('returned vectors are L2-normalized', async () => {
  const { createGeminiEmbedder } = await loadEmbedder()
  const embedder = createGeminiEmbedder({
    client: {
      async embedContent() {
        return { embedding: { values: [2, 2, 1, 0] } }
      },
      async batchEmbedContents() {
        return {
          embeddings: [{ values: [0, 5, 0, 0] }, { values: [1, 1, 1, 1] }],
        }
      },
    },
    model: 'gemini-embedding-001',
    dimensions: 4,
  })

  const query = await embedder.embedQuery('pergunta')
  const documents = await embedder.embedDocuments(['a', 'b'])

  for (const vector of [query, ...documents]) {
    assert.ok(Math.abs(vectorNorm(vector) - 1) < 1e-9)
  }
  assert.deepEqual(documents[0], [0, 1, 0, 0])
})

test('deterministic embedder returns the same normalized vector for the same text', async () => {
  const { createDeterministicEmbedder } = await loadEmbedder()
  const embedder = createDeterministicEmbedder({ dimensions: 64 })

  const first = await embedder.embedQuery('segregação de funções')
  const second = await embedder.embedQuery('segregação de funções')
  const other = await embedder.embedQuery('cadeia de fornecimento')
  const [document] = await embedder.embedDocuments(['segregação de funções'])

  assert.equal(first.length, 64)
  assert.deepEqual(first, second)
  assert.deepEqual(document, first)
  assert.notDeepEqual(first, other)
  assert.ok(Math.abs(vectorNorm(first) - 1) < 1e-9)
})

// T47 — adaptador de geração Gemini

function createRecordingClient(response = fixture('generate-success')) {
  const calls = []
  return {
    calls,
    async generateContent(model, body, options) {
      calls.push({ model, body, options })
      return structuredClone(response)
    },
  }
}

test('request has systemInstruction, maps assistant to model, and has no tools or toolConfig', async () => {
  const { createGeminiLlmAdapter } = await loadGeminiLlmAdapter()
  const client = createRecordingClient()
  const adapter = createGeminiLlmAdapter({ client, model: 'gemini-test' })
  const controller = new AbortController()

  await adapter.generate({
    system: 'Instruções do sistema e trechos.',
    messages: [
      { role: 'user', content: 'O que é R02?' },
      { role: 'assistant', content: 'Segregação de funções.' },
      { role: 'user', content: 'E a referência ISO dela?' },
    ],
    signal: controller.signal,
  })

  assert.equal(client.calls.length, 1)
  const [{ model, body, options }] = client.calls
  assert.equal(model, 'gemini-test')
  assert.equal(options.signal, controller.signal)
  assert.deepEqual(body.systemInstruction, {
    parts: [{ text: 'Instruções do sistema e trechos.' }],
  })
  assert.deepEqual(body.contents, [
    { role: 'user', parts: [{ text: 'O que é R02?' }] },
    { role: 'model', parts: [{ text: 'Segregação de funções.' }] },
    { role: 'user', parts: [{ text: 'E a referência ISO dela?' }] },
  ])
  assert.equal('tools' in body, false)
  assert.equal('toolConfig' in body, false)
  assert.equal(body.generationConfig.temperature, 0.2)
  assert.equal(body.generationConfig.maxOutputTokens, 1024)
})

test('request asks for JSON with the answer, sourceIds, coverage and suggestedRoute schema', async () => {
  const { createGeminiLlmAdapter } = await loadGeminiLlmAdapter()
  const client = createRecordingClient()
  const adapter = createGeminiLlmAdapter({ client, model: 'gemini-test' })

  await adapter.generate({
    system: 'Sistema.',
    messages: [{ role: 'user', content: 'O que é R02?' }],
  })

  const { generationConfig } = client.calls[0].body
  assert.equal(generationConfig.responseMimeType, 'application/json')
  const schema = generationConfig.responseSchema
  assert.equal(schema.type, 'OBJECT')
  assert.deepEqual(Object.keys(schema.properties).sort(), [
    'answer',
    'coverage',
    'sourceIds',
    'suggestedRoute',
  ])
  assert.equal(schema.properties.answer.type, 'STRING')
  assert.equal(schema.properties.sourceIds.type, 'ARRAY')
  assert.equal(schema.properties.sourceIds.items.type, 'STRING')
  assert.deepEqual(schema.properties.coverage.enum, ['full', 'partial', 'none'])
  assert.deepEqual(schema.required, ['answer', 'sourceIds', 'coverage'])
})

test('returns the concatenated text and usage from usageMetadata', async () => {
  const { createGeminiLlmAdapter } = await loadGeminiLlmAdapter()
  const adapter = createGeminiLlmAdapter({
    client: createRecordingClient(),
    model: 'gemini-test',
  })

  const result = await adapter.generate({
    system: 'Sistema.',
    messages: [{ role: 'user', content: 'O que é R02?' }],
  })

  assert.deepEqual(JSON.parse(result.text), {
    answer: 'A R02 bloqueia a autoaprovação.',
    sourceIds: ['R02'],
    coverage: 'full',
  })
  assert.deepEqual(result.usage, { inputTokens: 812, outputTokens: 41 })
  assert.equal(
    validateGeneratedResponse({ text: result.text, retrievedChunks }).sources[0]
      .id,
    'R02',
  )
})

test('a blocked or empty candidate becomes text that the validator turns into the default refusal', async () => {
  const { createGeminiLlmAdapter } = await loadGeminiLlmAdapter()

  for (const name of ['generate-blocked', 'generate-safety-finish']) {
    const adapter = createGeminiLlmAdapter({
      client: createRecordingClient(fixture(name)),
      model: 'gemini-test',
    })
    const result = await adapter.generate({
      system: 'Sistema.',
      messages: [{ role: 'user', content: 'Pergunta bloqueada.' }],
    })

    assert.equal(typeof result.text, 'string', name)
    const validated = validateGeneratedResponse({
      text: result.text,
      retrievedChunks,
    })
    assert.equal(validated.coverage, 'none', name)
    assert.equal(validated.answer, DEFAULT_REFUSAL, name)
    assert.deepEqual(validated.sources, [], name)
  }
})

test('actorId and identity fields never appear in the request body', async () => {
  const { createGeminiLlmAdapter } = await loadGeminiLlmAdapter()
  const client = createRecordingClient()
  const adapter = createGeminiLlmAdapter({ client, model: 'gemini-test' })

  await adapter.generate({
    system: 'Sistema.',
    messages: [{ role: 'user', content: 'O que é R01?' }],
  })
  assert.doesNotMatch(
    JSON.stringify(client.calls[0].body),
    /actorId|selectedActorId|X-Agent-Client/i,
  )

  // A fábrica liga o adaptador ao `fetch` injetado, sem rede real.
  const { createLlmAdapter } = await import('./llmAdapter.js')
  const fakeFetch = createFakeFetch([{ body: fixture('generate-success') }])
  const wired = createLlmAdapter({
    env: { GEMINI_API_KEY: API_KEY, GEMINI_MODEL: 'gemini-test' },
    fetch: fakeFetch,
  })
  const result = await wired.generate({
    system: 'Sistema.',
    messages: [{ role: 'user', content: 'O que é R02?' }],
  })

  assert.equal(fakeFetch.calls.length, 1)
  assert.equal(
    fakeFetch.calls[0].url,
    `${BASE_URL}/models/gemini-test:generateContent`,
  )
  assert.equal(fakeFetch.calls[0].options.body.includes(API_KEY), false)
  assert.doesNotMatch(fakeFetch.calls[0].options.body, /actorId/i)
  assert.equal(JSON.parse(result.text).sourceIds[0], 'R02')
})
