import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { readScreenList } from '../lib/specContract.mjs'

const specPath = fileURLToPath(new URL('../../../../spec.md', import.meta.url))
let tempDir

after(async () => {
  if (tempDir) await rm(tempDir, { recursive: true, force: true })
})

test('readScreenList devolve os 13 prints da spec, na ordem da tabela', async () => {
  const screens = await readScreenList(specPath)

  assert.equal(screens.length, 13)
  assert.equal(screens[0], '01-vazio.png')
  assert.equal(screens[10], '11-cold-start.png')
  assert.equal(screens.at(-2), 'A-fonte-rodape.png')
  assert.equal(screens.at(-1), 'B-trecho-expansivel.png')
})

test('readScreenList acompanha uma mudança de nome na tabela', async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'spec-contract-'))
  const renamedSpec = join(tempDir, 'spec.md')
  const original = await readFile(specPath, 'utf8')
  await writeFile(
    renamedSpec,
    original.replace('`05-erro.png`', '`05-falha.png`'),
  )

  const screens = await readScreenList(renamedSpec)

  assert.ok(screens.includes('05-falha.png'))
  assert.ok(!screens.includes('05-erro.png'))
})

test('readScreenList falha quando a seção não existe', async () => {
  tempDir ??= await mkdtemp(join(tmpdir(), 'spec-contract-'))
  const emptySpec = join(tempDir, 'vazia.md')
  await writeFile(emptySpec, '# Spec sem lista\n')

  await assert.rejects(readScreenList(emptySpec), /Lista de prints/)
})
