import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AGENT_ALLOWED_ROUTES,
  createFakeLlmAdapter,
  createLlmAdapter,
  DEFAULT_REFUSAL,
  validateGeneratedResponse,
} from './index.js'

const request = {
  system: 'Use only the supplied rule excerpts.',
  messages: [{ role: 'user', content: 'Explique a regra.' }],
}

const retrievedChunks = [
  {
    id: 'R02',
    title: 'Rótulo confiável do frontmatter',
    route: '/politicas-e-padroes',
    text: '## Comportamento\nA autoaprovação é bloqueada.',
  },
  {
    id: 'R03',
    title: 'Outra regra',
    route: '/politicas-e-padroes',
    text: '## Condição\nFornecedor crítico sem avaliação.',
  },
]

function modelResponse(overrides = {}) {
  return JSON.stringify({
    answer: 'A resposta sustentada pelo trecho.',
    sourceIds: ['R02'],
    coverage: 'full',
    ...overrides,
  })
}

test('selects the fake adapter by configuration and returns deterministic JSON', async () => {
  const adapter = createLlmAdapter({ env: { LLM_PROVIDER: 'fake' } })
  const first = await adapter.generate(request)
  const second = await adapter.generate(request)

  assert.deepEqual(Object.keys(adapter), ['generate'])
  assert.deepEqual(first, second)
  assert.deepEqual(JSON.parse(first.text), {
    answer: DEFAULT_REFUSAL,
    sourceIds: [],
    coverage: 'none',
  })
  assert.deepEqual(first.usage, { inputTokens: 0, outputTokens: 0 })
})

test('uses the fake adapter for demo without a key and rejects missing or unsupported providers', () => {
  assert.deepEqual(
    Object.keys(createLlmAdapter({ env: {}, demo: true })),
    ['generate'],
  )
  assert.throws(
    () => createLlmAdapter({ env: {} }),
    /LLM_PROVIDER must be configured/,
  )
  assert.throws(
    () =>
      createLlmAdapter({
        env: { LLM_PROVIDER: 'openai', LLM_API_KEY: 'configured-outside-test' },
      }),
    /Unsupported LLM_PROVIDER "openai"/,
  )
})

test('fake adapter validates its inputs and honors an aborted signal', async () => {
  const adapter = createFakeLlmAdapter()

  await assert.rejects(
    adapter.generate({ ...request, system: '' }),
    /system must be a non-empty string/,
  )
  await assert.rejects(
    adapter.generate({ ...request, messages: [{ role: 'system', content: 'x' }] }),
    /messages must contain user or assistant messages/,
  )

  const controller = new AbortController()
  controller.abort()
  await assert.rejects(
    adapter.generate({ ...request, signal: controller.signal }),
    { name: 'AbortError' },
  )
})

test('maps cited source IDs to trusted frontmatter labels and retrieved text', () => {
  const response = validateGeneratedResponse({
    text: modelResponse({ sourceIds: ['R02', 'R03'], coverage: 'partial' }),
    retrievedChunks,
  })

  assert.deepEqual(response, {
    answer: 'A resposta sustentada pelo trecho.',
    sources: [
      {
        id: 'R02',
        title: 'Rótulo confiável do frontmatter',
        route: '/politicas-e-padroes',
        excerpt: '## Comportamento\nA autoaprovação é bloqueada.',
      },
      {
        id: 'R03',
        title: 'Outra regra',
        route: '/politicas-e-padroes',
        excerpt: '## Condição\nFornecedor crítico sem avaliação.',
      },
    ],
    coverage: 'partial',
  })
})

test('refuses malformed JSON, invalid shapes, unknown sources, and unsupported routes', () => {
  const invalidResponses = [
    '{',
    JSON.stringify({ answer: 'Resposta sem campos obrigatórios.' }),
    modelResponse({ sourceIds: ['R99'] }),
    modelResponse({ suggestedRoute: 'https://example.com' }),
    modelResponse({ title: 'Rótulo fornecido pelo modelo' }),
    modelResponse({ sourceIds: ['R02', 'R02'] }),
  ]

  for (const text of invalidResponses) {
    assert.deepEqual(
      validateGeneratedResponse({ text, retrievedChunks }),
      {
        answer: DEFAULT_REFUSAL,
        sources: [],
        coverage: 'none',
      },
    )
  }
})

test('replaces full or partial answers without source IDs with the standard refusal', () => {
  for (const coverage of ['full', 'partial']) {
    assert.deepEqual(
      validateGeneratedResponse({
        text: modelResponse({ sourceIds: [], coverage }),
        retrievedChunks,
      }),
      {
        answer: DEFAULT_REFUSAL,
        sources: [],
        coverage: 'none',
      },
    )
  }
})

test('normalizes coverage none to a refusal and preserves only an allowed internal route', () => {
  const response = validateGeneratedResponse({
    text: modelResponse({
      answer: 'Conteúdo gerado sem base.',
      sourceIds: [],
      coverage: 'none',
      suggestedRoute: '/compras',
    }),
    retrievedChunks,
  })

  assert.deepEqual(response, {
    answer: DEFAULT_REFUSAL,
    sources: [],
    coverage: 'none',
    suggestedRoute: '/compras',
  })
  assert.ok(AGENT_ALLOWED_ROUTES.includes(response.suggestedRoute))
})

test('rejects source IDs when no retrieved chunks were supplied', () => {
  assert.deepEqual(
    validateGeneratedResponse({
      text: modelResponse(),
      retrievedChunks: [],
    }),
    {
      answer: DEFAULT_REFUSAL,
      sources: [],
      coverage: 'none',
    },
  )
  assert.throws(
    () => validateGeneratedResponse({ text: '{}', retrievedChunks: null }),
    /retrievedChunks must be an array/,
  )
})
