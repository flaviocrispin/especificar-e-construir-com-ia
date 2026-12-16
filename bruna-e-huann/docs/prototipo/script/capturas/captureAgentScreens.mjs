// Gera os prints das telas do Assistente de regras.
// Uso (na pasta auditTrace/, com `npm run dev:frontend` rodando):
//   npm run capture:agent                 gera todos os prints
//   npm run capture:agent -- --draft      gera um rascunho de /agent fora do repositório
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { readPngSize } from './lib/screens.mjs'
import { openAgentPage } from './lib/session.mjs'

const BASE_URL = process.env.CAPTURE_BASE_URL ?? 'http://localhost:5173'

// O script fica fora do workspace; o Playwright vem do node_modules do frontend.
const frontendRequire = createRequire(
  new URL('../../../../auditTrace/src/frontend/package.json', import.meta.url),
)

async function isFrontendRunning(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(3000) })
    return response.ok
  } catch {
    return false
  }
}

async function captureDraft(browser) {
  const { page, context } = await openAgentPage(browser, { baseUrl: BASE_URL })
  await page.getByText('Rafael Almeida').first().waitFor()
  await page.getByText('Pergunte sobre as regras de auditoria').waitFor()

  const file = join(await mkdtemp(join(tmpdir(), 'agent-draft-')), 'agent.png')
  await writeFile(file, await page.screenshot({ animations: 'disabled', caret: 'hide' }))
  await context.close()

  const { width, height } = readPngSize(await readFile(file))
  console.log(`Rascunho: ${file} (${width}×${height})`)
}

async function main(args) {
  if (!(await isFrontendRunning(BASE_URL))) {
    console.error(
      `O frontend não respondeu em ${BASE_URL}. Inicie o frontend com npm run dev:frontend.`,
    )
    process.exitCode = 1
    return
  }

  const { chromium } = frontendRequire('playwright')
  const browser = await chromium.launch()
  try {
    if (args.includes('--draft')) await captureDraft(browser)
    else console.log('Frontend e navegador prontos.')
  } finally {
    await browser.close()
  }
}

await main(process.argv.slice(2))
