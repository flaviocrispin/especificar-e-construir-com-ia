// Gera os prints das telas do Assistente de regras.
// Uso (na pasta auditTrace/, com `npm run dev:frontend` rodando):
//   npm run capture:agent
import { createRequire } from 'node:module'
import process from 'node:process'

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

async function main() {
  if (!(await isFrontendRunning(BASE_URL))) {
    console.error(
      `O frontend não respondeu em ${BASE_URL}. Inicie o frontend com npm run dev:frontend.`,
    )
    process.exitCode = 1
    return
  }

  const { chromium } = frontendRequire('playwright')
  const browser = await chromium.launch()
  await browser.close()
  console.log('Frontend e navegador prontos.')
}

await main()
