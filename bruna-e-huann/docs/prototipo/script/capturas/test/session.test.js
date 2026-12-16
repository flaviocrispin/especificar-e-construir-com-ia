import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import {
  AGENT_SESSION_STORAGE_KEY,
  contextOptions,
  FIXED_SESSION_ID,
  initialStorage,
} from '../lib/session.mjs'

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

test('contextOptions fixa tela, escala, idioma, fuso e movimento', () => {
  assert.deepEqual(contextOptions(), {
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    reducedMotion: 'reduce',
  })
})

test('a chave do sessionStorage é a mesma do store do agent', async () => {
  const storeSource = await readFile(
    new URL(
      '../../../../../auditTrace/src/frontend/src/features/agent/storeFactory.js',
      import.meta.url,
    ),
    'utf8',
  )
  assert.match(storeSource, new RegExp(`'${AGENT_SESSION_STORAGE_KEY}'`))
})

test('initialStorage escolhe a identidade USR-003 e uma sessão vazia', () => {
  const storage = initialStorage()

  assert.deepEqual(storage.localStorage, {
    'audittrace-demo-actor': 'USR-003',
  })
  const persisted = JSON.parse(
    storage.sessionStorage[AGENT_SESSION_STORAGE_KEY],
  )
  assert.equal(persisted.version, 0)
  assert.deepEqual(persisted.state, {
    sessionId: FIXED_SESSION_ID,
    conversations: [],
    activeConversationId: null,
    remaining: null,
  })
  assert.match(FIXED_SESSION_ID, UUID_V4)
})

test('initialStorage carrega conversas e cota informadas', () => {
  const conversation = {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'O que é R01?',
    messages: [],
    questionCount: 0,
    createdAt: '2026-12-14T13:00:00.000Z',
    updatedAt: '2026-12-14T13:00:00.000Z',
  }
  const storage = initialStorage({
    conversations: [conversation],
    activeConversationId: conversation.id,
    remaining: 0,
  })
  const { state } = JSON.parse(
    storage.sessionStorage[AGENT_SESSION_STORAGE_KEY],
  )

  assert.deepEqual(state.conversations, [conversation])
  assert.equal(state.activeConversationId, conversation.id)
  assert.equal(state.remaining, 0)
})

test('session.mjs não importa o Playwright', async () => {
  const source = await readFile(
    new URL('../lib/session.mjs', import.meta.url),
    'utf8',
  )
  assert.doesNotMatch(source, /from ['"]playwright|require\(['"]playwright/)
})
