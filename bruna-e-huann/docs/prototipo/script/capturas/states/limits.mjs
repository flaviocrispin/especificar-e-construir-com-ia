// Estados 8, 9 e 11: limite de 500 caracteres, limite de 30 perguntas e
// espera de cold start. Nenhum depende da API real.
import { readFileSync } from 'node:fs'
import { FIXED_TIME, initialStorage } from '../lib/session.mjs'
import { withAgentPage } from './mainFlow.mjs'

const MAX_QUESTION_LENGTH = 500
const COLD_START_ELAPSED_MS = 30_000
const LONG_QUESTION =
  'Explique como a R01 trata uma compra aprovada cujo valor foi alterado depois da aprovação. '
    .repeat(8)
    .slice(0, MAX_QUESTION_LENGTH)

function fixture(name) {
  const url = new URL(`../fixtures/${name}.json`, import.meta.url)
  return JSON.parse(readFileSync(url, 'utf8')).data
}

// Conversas da sessão no formato do store do agent. IDs fixos (UUID v4)
// e horários fixos deixam o print igual a cada execução.
function message(id, minute, role, content, response) {
  return {
    id,
    role,
    content,
    createdAt: `2026-12-14T13:${String(minute).padStart(2, '0')}:00.000Z`,
    ...(response
      ? {
          sources: response.sources,
          coverage: response.coverage,
          ...(response.suggestedRoute
            ? { suggestedRoute: response.suggestedRoute }
            : {}),
        }
      : {}),
  }
}

function conversation(id, title, questionCount, minute, messages) {
  const timestamp = `2026-12-14T13:${String(minute).padStart(2, '0')}:00.000Z`
  return {
    id,
    title,
    messages,
    questionCount,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

function sessionAtLimit() {
  const r01 = fixture('r01')
  const partialR02 = fixture('partialR02')
  const r04 = fixture('limitReached')

  // 12 + 10 + 8 = 30 perguntas. A lista do painel vai da mais recente
  // para a mais antiga; cada conversa guarda só as últimas trocas.
  const conversations = [
    conversation(
      'c3a1e2f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
      'Como a R04 encontra riscos indiretos?',
      8,
      40,
      [
        message(
          'd1a1e2f4-5b6c-4d7e-8f90-1a2b3c4d5e01',
          39,
          'user',
          'Como a R04 encontra riscos indiretos?',
        ),
        message(
          'd1a1e2f4-5b6c-4d7e-8f90-1a2b3c4d5e02',
          40,
          'assistant',
          r04.answer,
          r04,
        ),
      ],
    ),
    conversation(
      'c2a1e2f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
      'Na R02, qual a faixa de valor que exige aprovador substituto?',
      10,
      25,
      [
        message(
          'd2a1e2f4-5b6c-4d7e-8f90-1a2b3c4d5e01',
          24,
          'user',
          'Na R02, qual a faixa de valor que exige aprovador substituto?',
        ),
        message(
          'd2a1e2f4-5b6c-4d7e-8f90-1a2b3c4d5e02',
          25,
          'assistant',
          partialR02.answer,
          partialR02,
        ),
      ],
    ),
    conversation(
      'c1a1e2f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
      'O que é R01 e quando ela é disparada?',
      12,
      10,
      [
        message(
          'd3a1e2f4-5b6c-4d7e-8f90-1a2b3c4d5e01',
          9,
          'user',
          'O que é R01 e quando ela é disparada?',
        ),
        message(
          'd3a1e2f4-5b6c-4d7e-8f90-1a2b3c4d5e02',
          10,
          'assistant',
          r01.answer,
          r01,
        ),
      ],
    ),
  ]

  return initialStorage({
    conversations,
    activeConversationId: conversations[0].id,
    remaining: 0,
  })
}

const limitStates = [
  {
    id: '08',
    file: '08-limite-500.png',
    // Campo com 500 caracteres e uma tentativa de digitar mais um.
    capture: (env) =>
      withAgentPage(env, {}, async ({ page }) => {
        const field = page.getByPlaceholder(
          'Escreva sua pergunta sobre as regras...',
        )
        await field.fill(LONG_QUESTION)
        await field.press('End')
        await page.keyboard.type('x')
        await page.getByText('0 caracteres restantes').waitFor()
        await page
          .getByText('Você chegou ao limite de 500 caracteres.')
          .waitFor()
      }),
  },
  {
    id: '09',
    file: '09-limite-30.png',
    // Sessão pré-carregada com três conversas e a cota esgotada.
    capture: (env) =>
      withAgentPage(env, { storage: sessionAtLimit() }, async ({ page }) => {
        await page
          .getByText('Você usou as 30 perguntas desta sessão.')
          .waitFor()
        await page.getByText('0 de 30 perguntas restantes').waitFor()
      }),
  },
  {
    id: '11',
    file: '11-cold-start.png',
    // O GET /api/health fica segurado. O relógio da página salta para 30 s
    // depois da abertura e para ali: a barra de progresso fica sempre no
    // mesmo ponto.
    capture: (env) =>
      withAgentPage(
        env,
        { scenario: 'coldStart', waitReady: false },
        async ({ page }) => {
          await page
            .getByRole('heading', { name: 'Preparando o assistente' })
            .waitFor()
          await page.clock.pauseAt(
            new Date(FIXED_TIME.getTime() + COLD_START_ELAPSED_MS),
          )
          await page
            .getByPlaceholder('Aguarde o assistente ficar pronto')
            .waitFor()
        },
      ),
  },
]

export { limitStates, LONG_QUESTION }
