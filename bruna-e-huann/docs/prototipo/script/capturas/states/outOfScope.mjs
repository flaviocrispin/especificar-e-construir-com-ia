// Estados 7 e 10: recusas, norma fora da base e resposta parcial.
import { askQuestion, waitForRemaining } from '../lib/session.mjs'
import { withAgentPage } from './mainFlow.mjs'

const outOfScopeStates = [
  {
    id: '07',
    file: '07-fora-da-base.png',
    capture: (env) =>
      withAgentPage(env, {}, async ({ page }) => {
        await askQuestion(page, 'Me ajuda a escrever um e-mail?')
        await waitForRemaining(page, 29)
        await askQuestion(page, 'Qual o status da compra #12?')
        await waitForRemaining(page, 28)
        await page
          .getByRole('link', { name: 'Abrir o módulo Compras' })
          .waitFor()
      }),
  },
  {
    id: '10',
    file: '10-parcial-e-norma-ausente.png',
    capture: (env) =>
      withAgentPage(env, {}, async ({ page }) => {
        await askQuestion(page, 'O que diz o controle A.8.24 da ISO?')
        await waitForRemaining(page, 29)
        await askQuestion(
          page,
          'Na R02, qual a faixa de valor que exige aprovador substituto?',
        )
        await waitForRemaining(page, 28)
        await page.getByText('Parte da pergunta está fora da base.').waitFor()
        // As duas respostas não cabem com o campo: o print começa na
        // primeira pergunta para mostrar a recusa da norma e o aviso âmbar.
        // O texto também é o título da conversa; o balão é a última ocorrência.
        return {
          anchor: page
            .getByText('O que diz o controle A.8.24 da ISO?', { exact: true })
            .last(),
        }
      }),
  },
]

export { outOfScopeStates }
