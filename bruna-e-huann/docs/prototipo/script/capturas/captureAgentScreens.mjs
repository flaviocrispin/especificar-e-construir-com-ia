// Gera os prints das telas do Assistente de regras.
// Uso (na pasta auditTrace/, com `npm run dev:frontend` rodando):
//   npm run capture:agent                    gera todos os prints e confere a pasta
//   npm run capture:agent -- --only 01,05    gera só os estados indicados
//   npm run capture:agent -- --check-only    só confere a pasta telas/
//   npm run capture:agent -- --draft         gera um rascunho de /agent fora do repositório
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { assertOutput, readPngSize } from './lib/screens.mjs'
import { captureStable, launchOptions, openAgentPage } from './lib/session.mjs'
import { readScreenList } from './lib/specContract.mjs'
import { citationStates } from './states/citation.mjs'
import { failureStates } from './states/failures.mjs'
import { limitStates } from './states/limits.mjs'
import { mainFlowStates } from './states/mainFlow.mjs'
import { outOfScopeStates } from './states/outOfScope.mjs'

const BASE_URL = process.env.CAPTURE_BASE_URL ?? 'http://localhost:5173'
const SCREENS_DIR = fileURLToPath(new URL('./telas/', import.meta.url))
const SPEC_PATH = fileURLToPath(new URL('../../../spec.md', import.meta.url))

// Um registro por estado: { id, file, capture({ browser, baseUrl }) => Buffer }
const STATES = [
  ...mainFlowStates,
  ...failureStates,
  ...outOfScopeStates,
  ...limitStates,
  ...citationStates,
]

// O script fica fora do workspace; o Playwright vem do node_modules do frontend.
const frontendRequire = createRequire(
  new URL('../../../../auditTrace/src/frontend/package.json', import.meta.url),
)

function parseArgs(args) {
  const onlyIndex = args.indexOf('--only')
  return {
    draft: args.includes('--draft'),
    checkOnly: args.includes('--check-only'),
    only:
      onlyIndex === -1
        ? null
        : (args[onlyIndex + 1] ?? '')
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean),
  }
}

function selectStates(only) {
  if (!only) return STATES
  return only.map((id) => {
    const state = STATES.find((candidate) => candidate.id === id)
    if (!state) throw new Error(`estado desconhecido: ${id}`)
    return state
  })
}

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
  await writeFile(
    file,
    await page.screenshot({ animations: 'disabled', caret: 'hide' }),
  )
  await context.close()

  const { width, height } = readPngSize(await readFile(file))
  console.log(`Rascunho: ${file} (${width}×${height})`)
}

async function checkOutput() {
  await assertOutput(SCREENS_DIR, await readScreenList(SPEC_PATH))
  console.log('Os prints batem com a lista da spec.')
}

async function main(args) {
  const options = parseArgs(args)
  if (options.checkOnly) return checkOutput()

  const states = selectStates(options.only)

  if (!(await isFrontendRunning(BASE_URL))) {
    throw new Error(
      `O frontend não respondeu em ${BASE_URL}. Inicie o frontend com npm run dev:frontend.`,
    )
  }

  const { chromium } = frontendRequire('playwright')
  const browser = await chromium.launch(launchOptions())
  try {
    if (options.draft) return await captureDraft(browser)

    await mkdir(SCREENS_DIR, { recursive: true })
    for (const state of states) {
      const png = await captureStable(state, { browser, baseUrl: BASE_URL })
      await writeFile(join(SCREENS_DIR, state.file), png)
      console.log(`ok  ${state.file}`)
    }
  } finally {
    await browser.close()
  }

  if (!options.only) await checkOutput()
}

try {
  await main(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
