import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { isAgentResponse } from '../lib/responseShape.mjs'

const fixturesDir = new URL('../fixtures/', import.meta.url)
const EXPECTED_FIXTURES = [
  'followUpR01.json',
  'limitReached.json',
  'missingNorm.json',
  'partialR02.json',
  'r01.json',
  'r02TwoSources.json',
  'refusalOperational.json',
  'refusalTopic.json',
]
const FORBIDDEN_WORDS = /\b(key|token|secret)\b/i

async function loadFixture(name) {
  return JSON.parse(await readFile(new URL(name, fixturesDir), 'utf8'))
}

test('a pasta fixtures tem exatamente as respostas simuladas do plano', async () => {
  const names = (await readdir(fixturesDir)).filter((name) =>
    name.endsWith('.json'),
  )
  assert.deepEqual(names.sort(), EXPECTED_FIXTURES)
})

for (const name of EXPECTED_FIXTURES) {
  test(`${name} segue o envelope { data } e o contrato da API`, async () => {
    const fixture = await loadFixture(name)
    assert.deepEqual(Object.keys(fixture), ['data'])
    assert.ok(isAgentResponse(fixture.data), `${name} fora do contrato`)
  })

  test(`${name} não contém chaves, tokens nem segredos`, async () => {
    const text = await readFile(new URL(name, fixturesDir), 'utf8')
    assert.doesNotMatch(text, FORBIDDEN_WORDS)
  })
}

test('isAgentResponse rejeita coverage fora do contrato', async () => {
  const { data } = await loadFixture('r01.json')
  assert.equal(isAgentResponse({ ...data, coverage: 'talvez' }), false)
})

test('isAgentResponse rejeita rota fora da lista permitida', async () => {
  const { data } = await loadFixture('r01.json')
  const sources = [{ ...data.sources[0], route: 'https://exemplo.invalid' }]
  assert.equal(isAgentResponse({ ...data, sources }), false)
  assert.equal(isAgentResponse({ ...data, suggestedRoute: '/admin' }), false)
})

test('isAgentResponse rejeita cota fora de 0 a 30', async () => {
  const { data } = await loadFixture('r01.json')
  assert.equal(isAgentResponse({ ...data, remaining: 31 }), false)
  assert.equal(isAgentResponse({ ...data, remaining: -1 }), false)
  assert.equal(isAgentResponse({ ...data, remaining: 1.5 }), false)
})

test('recusas não citam fontes e a operacional aponta para Compras', async () => {
  for (const name of [
    'refusalTopic.json',
    'refusalOperational.json',
    'missingNorm.json',
  ]) {
    const { data } = await loadFixture(name)
    assert.equal(data.coverage, 'none', name)
    assert.deepEqual(data.sources, [], name)
  }
  const { data } = await loadFixture('refusalOperational.json')
  assert.equal(data.suggestedRoute, '/compras')
})

test('as cotas seguem a ordem das pranchetas', async () => {
  assert.equal((await loadFixture('r01.json')).data.remaining, 29)
  assert.equal((await loadFixture('followUpR01.json')).data.remaining, 28)
  assert.equal((await loadFixture('limitReached.json')).data.remaining, 0)
})

test('os trechos das fontes são cópias literais da base de conhecimento', async () => {
  const knowledgeDir = new URL(
    '../../../../../auditTrace/src/backend/src/features/agent/knowledge/',
    import.meta.url,
  )
  const files = {
    R01: 'R01.md',
    R02: 'R02.md',
    R03: 'R03.md',
    R04: 'R04.md',
    'ISO27001-REFERENCIAS': 'iso-27001-referencias.md',
  }
  for (const name of EXPECTED_FIXTURES) {
    const { data } = await loadFixture(name)
    for (const source of data.sources) {
      const document = (
        await readFile(new URL(files[source.id], knowledgeDir), 'utf8')
      ).replace(/\r\n/g, '\n')
      assert.ok(
        document.includes(source.excerpt),
        `${name}: trecho de ${source.id} não existe na base`,
      )
      assert.match(document, new RegExp(`^title: ${source.title}$`, 'm'))
    }
  }
})

test('respostas com conteúdo citam só as regras R01 a R04 e a referência ISO', async () => {
  const allowedIds = new Set([
    'R01',
    'R02',
    'R03',
    'R04',
    'ISO27001-REFERENCIAS',
  ])
  for (const name of EXPECTED_FIXTURES) {
    const { data } = await loadFixture(name)
    for (const source of data.sources) {
      assert.ok(allowedIds.has(source.id), `${name}: fonte ${source.id}`)
    }
  }
  const { data } = await loadFixture('r02TwoSources.json')
  assert.equal(data.sources.length, 2)
  assert.equal((await loadFixture('partialR02.json')).data.coverage, 'partial')
})
