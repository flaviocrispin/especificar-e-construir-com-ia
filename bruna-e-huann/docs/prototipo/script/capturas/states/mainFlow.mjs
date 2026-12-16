// Estados 1 a 4: do estado vazio ao acompanhamento sobre a R01.
import {
  askQuestion,
  openAgentPage,
  screenshot,
  waitForRemaining,
  waitUntilReady,
} from '../lib/session.mjs'

const R01_SUGGESTION = 'O que é R01 e quando ela é disparada?'
const FOLLOW_UP = 'E a aprovação anterior some do histórico?'

async function withAgentPage(
  { browser, baseUrl },
  { waitReady = true, ...options },
  steps,
) {
  const session = await openAgentPage(browser, { baseUrl, ...options })
  try {
    if (waitReady) await waitUntilReady(session.page)
    // Um estado pode devolver { anchor } para fixar o print num elemento.
    const options = (await steps(session)) ?? {}
    return await screenshot(session.page, options)
  } finally {
    await session.context.close()
  }
}

async function askR01(page) {
  await page.getByRole('button', { name: R01_SUGGESTION }).click()
  await waitForRemaining(page, 29)
}

const mainFlowStates = [
  {
    id: '01',
    file: '01-vazio.png',
    capture: (env) =>
      withAgentPage(env, {}, async ({ page }) => {
        await page.getByText('Pergunte sobre as regras de auditoria').waitFor()
      }),
  },
  {
    id: '02',
    file: '02-carregando.png',
    // O cenário timeout segura a resposta: a tela fica no skeleton.
    capture: (env) =>
      withAgentPage(env, { scenario: 'timeout' }, async ({ page }) => {
        await page.getByRole('button', { name: R01_SUGGESTION }).click()
        await page.getByRole('status', { name: 'Gerando resposta' }).waitFor()
      }),
  },
  {
    id: '03',
    file: '03-resposta-r01.png',
    capture: (env) =>
      withAgentPage(env, {}, async ({ page }) => {
        await askR01(page)
        await page.getByText('Trecho da base de regras').waitFor()
      }),
  },
  {
    id: '04',
    file: '04-acompanhamento.png',
    capture: (env) =>
      withAgentPage(env, {}, async ({ page }) => {
        await askR01(page)
        await askQuestion(page, FOLLOW_UP)
        await waitForRemaining(page, 28)
      }),
  },
]

export { mainFlowStates, withAgentPage }
