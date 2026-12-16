// Alternativa B (trecho expansível), a escolhida: uma resposta sobre a R02
// com duas fontes, a primeira aberta. A alternativa A não foi implementada;
// o PNG dela vem do protótipo e o script só confere o arquivo.
import { askQuestion, waitForRemaining } from '../lib/session.mjs'
import { withAgentPage } from './mainFlow.mjs'

const citationStates = [
  {
    id: 'B',
    file: 'B-trecho-expansivel.png',
    capture: (env) =>
      withAgentPage(env, {}, async ({ page }) => {
        await askQuestion(page, 'O que é a R02 e qual a referência ISO dela?')
        await waitForRemaining(page, 29)
        const sources = page.getByRole('region', { name: 'Fontes citadas' })
        // Só a primeira fonte vem aberta; a segunda tem o trecho oculto.
        await sources.getByText('Trecho da base de regras').first().waitFor()
        await sources
          .getByText('Referências ISO/IEC 27001:2022 citadas pelo AuditTrace')
          .waitFor()
      }),
  },
]

export { citationStates }
