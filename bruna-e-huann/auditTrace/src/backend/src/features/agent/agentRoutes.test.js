import assert from 'node:assert/strict'
import express from 'express'
import test from 'node:test'
import { createApp } from '../../app.js'
import {
  apiErrorHandler,
  apiNotFoundHandler,
} from '../../shared/http/apiResponses.js'
import { createAgentRoutes, DEFAULT_REFUSAL } from './index.js'

const fakeSourceAnswer = JSON.stringify({
  answer: 'A resposta fundamentada na R02.',
  sourceIds: ['R02'],
  coverage: 'full',
})

function createLogger() {
  const entries = []
  return {
    entries,
    info(entry) {
      entries.push(JSON.parse(entry))
    },
  }
}

async function listen(app) {
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance))
  })
  const address = server.address()
  return {
    baseUrl: `http://127.0.0.1:${address.port}/api/agent`,
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}

function createIsolatedAgentApp(options = {}) {
  const app = express()
  app.set('trust proxy', 1)
  app.use(express.json())
  app.use(
    '/api/agent',
    createAgentRoutes({
      env: { LLM_PROVIDER: 'fake' },
      logger: { info() {} },
      ...options,
    }),
  )
  app.use(apiNotFoundHandler)
  app.use(apiErrorHandler)
  return app
}

async function postMessage(
  server,
  {
    sessionId = 'session-001',
    ip = '203.0.113.10',
    body = {
      conversationId: 'conversation-001',
      question: 'O que acontece quando o solicitante tenta aprovar a própria compra?',
      history: [],
    },
  } = {},
) {
  const response = await fetch(`${server.baseUrl}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Agent-Session': sessionId,
      'X-Forwarded-For': ip,
    },
    body: JSON.stringify(body),
  })
  return { response, payload: await response.json() }
}

test('POST returns a grounded response, remaining quota, and structured logs without content', async (t) => {
  const logs = createLogger()
  const adapterCalls = []
  const server = await listen(
    createIsolatedAgentApp({
      logger: logs,
      llmAdapter: {
        async generate(input) {
          adapterCalls.push(input)
          return {
            text: fakeSourceAnswer,
            usage: { inputTokens: 12, outputTokens: 8 },
          }
        },
      },
    }),
  )
  t.after(() => server.close())

  const question = 'O que acontece quando o solicitante tenta aprovar a própria compra?'
  const { response, payload } = await postMessage(server, {
    body: {
      conversationId: 'conversation-001',
      question,
      history: [],
    },
  })

  assert.equal(response.status, 200)
  assert.deepEqual(payload.data, {
    answer: 'A resposta fundamentada na R02.',
    sources: [
      {
        id: 'R02',
        title: 'Segregação de funções',
        route: '/politicas-e-padroes',
      },
    ],
    coverage: 'full',
    remaining: 29,
  })
  assert.equal(adapterCalls.length, 1)
  assert.equal(adapterCalls[0].messages.at(-1).content, question)
  assert.equal('tools' in adapterCalls[0], false)
  assert.equal(logs.entries.length, 1)
  assert.equal(logs.entries[0].outcome, 'ok')
  assert.deepEqual(Object.keys(logs.entries[0]).sort(), [
    'coverage',
    'inputTokens',
    'llmLatencyMs',
    'outcome',
    'outputTokens',
    'requestId',
    'sessionHash',
    'sourceIds',
    'totalLatencyMs',
  ])
  assert.match(logs.entries[0].requestId, /^[0-9a-f-]{36}$/)
  assert.equal(logs.entries[0].sessionHash.length, 16)
  assert.equal(JSON.stringify(logs.entries[0]).includes(question), false)
  assert.equal(JSON.stringify(logs.entries[0]).includes(payload.data.answer), false)
})

test('logs invalid agent requests without including the submitted question', async (t) => {
  const logs = createLogger()
  const server = await listen(createIsolatedAgentApp({ logger: logs }))
  t.after(() => server.close())

  const secretText = 'private-question-'
  const { response } = await postMessage(server, {
    body: {
      conversationId: 'conversation-invalid',
      question: `${secretText}${'x'.repeat(501)}`,
      history: [],
    },
  })

  assert.equal(response.status, 400)
  assert.equal(logs.entries.length, 1)
  assert.equal(logs.entries[0].outcome, 'validation_error')
  assert.equal(logs.entries[0].sessionHash.length, 16)
  assert.equal(JSON.stringify(logs.entries[0]).includes(secretText), false)
  assert.equal(
    JSON.stringify(logs.entries[0]).includes('Esse conteúdo não está'),
    false,
  )
})

test('returns the standard refusal without calling the LLM when retrieval has no match', async (t) => {
  const adapterCalls = []
  const server = await listen(
    createIsolatedAgentApp({
      llmAdapter: {
        async generate(input) {
          adapterCalls.push(input)
          return { text: fakeSourceAnswer, usage: {} }
        },
      },
    }),
  )
  t.after(() => server.close())

  const { response, payload } = await postMessage(server, {
    body: {
      conversationId: 'conversation-002',
      question: 'xyzzyplugh',
      history: [],
    },
  })

  assert.equal(response.status, 200)
  assert.deepEqual(payload.data, {
    answer: DEFAULT_REFUSAL,
    sources: [],
    coverage: 'none',
    remaining: 29,
  })
  assert.equal(adapterCalls.length, 0)
})

test('rejects questions over 500 characters and keeps the failed request quota', async (t) => {
  const server = await listen(createIsolatedAgentApp())
  t.after(() => server.close())

  const invalid = await postMessage(server, {
    body: {
      conversationId: 'conversation-003',
      question: 'x'.repeat(501),
      history: [],
    },
  })
  assert.equal(invalid.response.status, 400)
  assert.match(invalid.payload.error.message, /500 caracteres/)

  const valid = await postMessage(server, {
    body: {
      conversationId: 'conversation-003',
      question: 'xyzzyplugh',
      history: [],
    },
  })
  assert.equal(valid.response.status, 200)
  assert.equal(valid.payload.data.remaining, 29)
})

test('blocks a session after 30 successful responses with a friendly 429', async (t) => {
  const server = await listen(createIsolatedAgentApp())
  t.after(() => server.close())

  for (let index = 0; index < 30; index += 1) {
    const result = await postMessage(server, {
      sessionId: 'session-limit',
      body: {
        conversationId: `conversation-${index}`,
        question: 'xyzzyplugh',
        history: [],
      },
    })
    assert.equal(result.response.status, 200)
    assert.equal(result.payload.data.remaining, 29 - index)
  }

  const limited = await postMessage(server, {
    sessionId: 'session-limit',
    body: {
      conversationId: 'conversation-blocked',
      question: 'xyzzyplugh',
      history: [],
    },
  })
  assert.equal(limited.response.status, 429)
  assert.match(limited.payload.error.message, /limite de 30 perguntas/)
})

test('trims history to the last ten exchanges before retrieval and generation', async (t) => {
  let generated
  const server = await listen(
    createIsolatedAgentApp({
      llmAdapter: {
        async generate(input) {
          generated = input
          return { text: fakeSourceAnswer, usage: {} }
        },
      },
    }),
  )
  t.after(() => server.close())

  const history = Array.from({ length: 24 }, (_, index) => ({
    role: index % 2 === 0 ? 'user' : 'assistant',
    content: `historico-${index}`,
  }))
  const { response } = await postMessage(server, {
    body: {
      conversationId: 'conversation-004',
      question: 'O que acontece com a autoaprovação da compra?',
      history,
    },
  })

  assert.equal(response.status, 200)
  assert.equal(generated.messages.length, 21)
  assert.equal(generated.messages[0].content, 'historico-4')
  assert.equal(generated.messages.at(-1).role, 'user')
})

test('enforces IP and global quotas from environment and reports the global cap in health', async (t) => {
  const env = {
    LLM_PROVIDER: 'fake',
    AGENT_IP_LIMIT_PER_HOUR: '1',
    AGENT_GLOBAL_DAILY_LIMIT: '1',
  }
  const server = await listen(
    createIsolatedAgentApp({
      env,
      llmAdapter: {
        async generate() {
          return { text: fakeSourceAnswer, usage: {} }
        },
      },
    }),
  )
  t.after(() => server.close())

  const first = await postMessage(server)
  assert.equal(first.response.status, 200)

  const ipLimited = await postMessage(server, {
    sessionId: 'session-002',
  })
  assert.equal(ipLimited.response.status, 429)
  assert.match(ipLimited.payload.error.message, /limite de consultas/)

  const anotherIp = await postMessage(server, {
    sessionId: 'session-003',
    ip: '203.0.113.11',
  })
  assert.equal(anotherIp.response.status, 429)
  assert.match(anotherIp.payload.error.message, /limite diário/)

  const healthResponse = await fetch(`${server.baseUrl}/health`)
  const health = await healthResponse.json()
  assert.deepEqual(health.data, {
    provider: 'fake',
    documentCount: 4,
    globalLimitReached: true,
  })
})

test('returns 504 on timeout, aborts the provider, and releases session and IP reservations', async (t) => {
  let calls = 0
  let wasAborted = false
  const server = await listen(
    createIsolatedAgentApp({
      timeoutMs: 15,
      llmAdapter: {
        generate({ signal }) {
          calls += 1
          if (calls > 1) return Promise.resolve({ text: fakeSourceAnswer, usage: {} })
          return new Promise(() => {
            signal.addEventListener(
              'abort',
              () => {
                wasAborted = true
              },
              { once: true },
            )
          })
        },
      },
    }),
  )
  t.after(() => server.close())

  const timedOut = await postMessage(server)
  assert.equal(timedOut.response.status, 504)
  assert.equal(wasAborted, true)

  const retried = await postMessage(server)
  assert.equal(retried.response.status, 200)
  assert.equal(retried.payload.data.remaining, 29)
})

test('mounts and serves agent routes in standard and demo application compositions', async (t) => {
  for (const demo of [false, true]) {
    const app = createApp({
      demo,
      agentOptions: {
        env: demo ? {} : { LLM_PROVIDER: 'fake' },
        logger: { info() {} },
      },
    })
    const server = await listen(app)
    t.after(() => server.close())

    const response = await fetch(`${server.baseUrl}/health`)
    const payload = await response.json()
    assert.equal(response.status, 200)
    assert.equal(payload.data.provider, 'fake')
    assert.equal(payload.data.documentCount, 4)
    assert.equal(payload.data.globalLimitReached, false)

    const message = await postMessage(server, {
      sessionId: `session-${demo ? 'demo' : 'standard'}`,
    })
    assert.equal(message.response.status, 200)
    assert.equal(message.payload.data.coverage, 'none')
    assert.equal(message.payload.data.remaining, 29)
  }
})
