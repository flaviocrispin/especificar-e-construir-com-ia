import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { readScreenList } from '../lib/specContract.mjs'
import { citationStates } from '../states/citation.mjs'
import { failureStates } from '../states/failures.mjs'
import { limitStates, LONG_QUESTION } from '../states/limits.mjs'
import { mainFlowStates } from '../states/mainFlow.mjs'
import { outOfScopeStates } from '../states/outOfScope.mjs'

const SPEC_PATH = new URL('../../../../spec.md', import.meta.url)
// A alternativa A não foi implementada: o PNG vem do protótipo.
const MANUAL_SCREENS = ['A-fonte-rodape.png']

const states = [
  ...mainFlowStates,
  ...failureStates,
  ...outOfScopeStates,
  ...limitStates,
  ...citationStates,
]

test('cada print da spec, menos os manuais, tem um estado', async () => {
  const expected = (await readScreenList(SPEC_PATH)).filter(
    (file) => !MANUAL_SCREENS.includes(file),
  )

  assert.deepEqual(states.map((state) => state.file).sort(), expected.sort())
})

test('os ids dos estados são únicos e são o prefixo do arquivo', () => {
  const ids = states.map((state) => state.id)

  assert.equal(new Set(ids).size, ids.length)
  for (const state of states) {
    assert.ok(
      state.file.startsWith(`${state.id}-`),
      `${state.id} não bate com ${state.file}`,
    )
    assert.equal(typeof state.capture, 'function')
  }
})

test('a pergunta longa do estado 08 tem o tamanho máximo do campo', async () => {
  const pageSource = await readFile(
    new URL(
      '../../../../../auditTrace/src/frontend/src/features/agent/pages/AgentPage.jsx',
      import.meta.url,
    ),
    'utf8',
  )
  const [, maxLength] = pageSource.match(/MAX_QUESTION_LENGTH = (\d+)/)

  assert.equal(LONG_QUESTION.length, Number(maxLength))
})
