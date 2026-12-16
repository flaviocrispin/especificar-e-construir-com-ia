import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { crc32, deflateSync } from 'node:zlib'
import { assertOutput, readPngSize } from '../lib/screens.mjs'

const SCREENS = [
  '01-vazio.png',
  '02-carregando.png',
  '03-resposta-r01.png',
  '04-acompanhamento.png',
  '05-erro.png',
  '06-timeout.png',
  '07-fora-da-base.png',
  '08-limite-500.png',
  '09-limite-30.png',
  '10-parcial-e-norma-ausente.png',
  '11-cold-start.png',
  'A-fonte-rodape.png',
  'B-trecho-expansivel.png',
]

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(typeAndData))
  return Buffer.concat([length, typeAndData, crc])
}

function createPng(width, height) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // profundidade de bits
  header[9] = 0 // escala de cinza
  const rows = Buffer.alloc((width + 1) * height)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

let fullPng
let tempDirs = []

async function folderWith(files) {
  const dir = await mkdtemp(join(tmpdir(), 'screens-'))
  tempDirs.push(dir)
  for (const [name, content] of Object.entries(files)) {
    await writeFile(join(dir, name), content)
  }
  return dir
}

function allScreens() {
  return Object.fromEntries(SCREENS.map((name) => [name, fullPng]))
}

before(() => {
  fullPng = createPng(1440, 900)
})

after(async () => {
  await Promise.all(
    tempDirs.map((dir) => rm(dir, { recursive: true, force: true })),
  )
  tempDirs = []
})

test('readPngSize lê largura e altura do IHDR', () => {
  assert.deepEqual(readPngSize(fullPng), { width: 1440, height: 900 })
})

test('readPngSize recusa um arquivo que não é PNG', () => {
  assert.throws(() => readPngSize(Buffer.from('não sou png')), /não é um PNG/)
})

test('assertOutput aceita os 13 PNGs corretos e ignora o README', async () => {
  const dir = await folderWith({ ...allScreens(), 'README.md': '# Índice' })
  await assert.doesNotReject(assertOutput(dir, SCREENS))
})

test('assertOutput acusa um PNG faltando', async () => {
  const files = allScreens()
  delete files['09-limite-30.png']
  const dir = await folderWith(files)

  await assert.rejects(
    assertOutput(dir, SCREENS),
    /faltando: 09-limite-30\.png/,
  )
})

test('assertOutput acusa um PNG com tamanho errado', async () => {
  const dir = await folderWith({
    ...allScreens(),
    '01-vazio.png': createPng(800, 600),
  })

  await assert.rejects(
    assertOutput(dir, SCREENS),
    /tamanho errado: 01-vazio\.png \(800×600\)/,
  )
})

test('assertOutput acusa um PNG fora da lista', async () => {
  const dir = await folderWith({ ...allScreens(), 'extra.png': fullPng })

  await assert.rejects(assertOutput(dir, SCREENS), /sobrando: extra\.png/)
})
