// Estados 5 e 6: erro e timeout, ambos com "Tentar novamente".
import { withAgentPage } from './mainFlow.mjs'

const R01_SUGGESTION = 'O que é R01 e quando ela é disparada?'
const CLIENT_TIMEOUT_MS = 60_000

const failureStates = [
  {
    id: '05',
    file: '05-erro.png',
    // O cenário error devolve 500 no POST /api/agent/messages.
    capture: (env) =>
      withAgentPage(env, { scenario: 'error' }, async ({ page }) => {
        await page.getByRole('button', { name: R01_SUGGESTION }).click()
        await page.getByText('Não foi possível gerar a resposta').waitFor()
      }),
  },
  {
    id: '06',
    file: '06-timeout.png',
    // O POST fica segurado e o relógio da página avança além do timeout do
    // cliente (60 s), sem esperar esse tempo de verdade.
    capture: (env) =>
      withAgentPage(env, { scenario: 'timeout' }, async ({ page }) => {
        await page.getByRole('button', { name: R01_SUGGESTION }).click()
        await page.getByRole('status', { name: 'Gerando resposta' }).waitFor()
        await page.clock.runFor(CLIENT_TIMEOUT_MS + 1_000)
        await page
          .getByText('Sem resposta em 60 segundos')
          .waitFor({ timeout: 5_000 })
      }),
  },
]

export { failureStates }
