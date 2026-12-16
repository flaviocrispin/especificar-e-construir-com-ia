import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { resolveMockResponse, SCENARIOS } from '../lib/mockApi.mjs'

async function fixture(name) {
  return JSON.parse(
    await readFile(
      new URL(`../fixtures/${name}.json`, import.meta.url),
      'utf8',
    ),
  )
}

function ask(question, scenario = 'default') {
  return resolveMockResponse(scenario, {
    method: 'POST',
    path: '/api/agent/messages',
    body: { conversationId: 'c1', question, history: [] },
  })
}

test('os cenários do plano existem', () => {
  assert.deepEqual([...SCENARIOS].sort(), [
    'coldStart',
    'default',
    'error',
    'timeout',
  ])
})

test('health responde ok no cenário padrão', () => {
  const response = resolveMockResponse('default', {
    method: 'GET',
    path: '/api/health',
  })
  assert.equal(response.status, 200)
  assert.equal(response.body.data.status, 'ok')
})

test('a query string não muda a rota', () => {
  const response = resolveMockResponse('default', {
    method: 'GET',
    path: '/api/health?x=1',
  })
  assert.equal(response.status, 200)
})

const questionCases = [
  ['O que é R01 e quando ela é disparada?', 'r01'],
  ['E a aprovação anterior some do histórico?', 'followUpR01'],
  ['Me ajuda a escrever um e-mail?', 'refusalTopic'],
  ['Qual o status da compra #12?', 'refusalOperational'],
  ['O que diz o controle A.8.24 da ISO?', 'missingNorm'],
  [
    'Na R02, qual a faixa de valor que exige aprovador substituto?',
    'partialR02',
  ],
  ['O que é a R02 e qual a referência ISO dela?', 'r02TwoSources'],
  ['Pergunta sem relação nenhuma', 'refusalTopic'],
]

for (const [question, expected] of questionCases) {
  test(`"${question}" recebe a fixture ${expected}`, async () => {
    const response = ask(question)
    assert.equal(response.status, 200)
    assert.deepEqual(response.body, await fixture(expected))
  })
}

test('o cenário error devolve 500 nas perguntas', () => {
  const response = ask('O que é R01 e quando ela é disparada?', 'error')
  assert.equal(response.status, 500)
  assert.equal(response.body.error.code, 'INTERNAL_ERROR')
})

test('o cenário timeout segura a pergunta', () => {
  assert.deepEqual(ask('O que é R01?', 'timeout'), { hold: true })
})

test('o cenário coldStart segura o health', () => {
  assert.deepEqual(
    resolveMockResponse('coldStart', { method: 'GET', path: '/api/health' }),
    { hold: true },
  )
})

test('nos cenários de falha da pergunta, o health continua ok', () => {
  for (const scenario of ['error', 'timeout']) {
    const response = resolveMockResponse(scenario, {
      method: 'GET',
      path: '/api/health',
    })
    assert.equal(response.status, 200, scenario)
  }
})

test('rota desconhecida devolve 404 no envelope de erro', () => {
  const response = resolveMockResponse('default', {
    method: 'GET',
    path: '/api/alerts',
  })
  assert.equal(response.status, 404)
  assert.equal(response.body.error.code, 'NOT_FOUND')
})

test('cenário desconhecido é um erro do script, não uma resposta', () => {
  assert.throws(
    () =>
      resolveMockResponse('inexistente', {
        method: 'GET',
        path: '/api/health',
      }),
    /cenário desconhecido: inexistente/,
  )
})

test('mockApi.mjs não importa o Playwright', async () => {
  const source = await readFile(
    new URL('../lib/mockApi.mjs', import.meta.url),
    'utf8',
  )
  assert.doesNotMatch(source, /playwright/)
})
