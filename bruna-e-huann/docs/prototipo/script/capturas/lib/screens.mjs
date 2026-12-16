import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
])
const EXPECTED_SIZE = Object.freeze({ width: 1440, height: 900 })

/**
 * Lê largura e altura do chunk IHDR de um PNG.
 *
 * @param {Buffer} buffer
 * @returns {{ width: number, height: number }}
 */
function readPngSize(buffer) {
  if (
    !Buffer.isBuffer(buffer) ||
    buffer.length < 24 ||
    !buffer.subarray(0, 8).equals(PNG_SIGNATURE) ||
    buffer.toString('ascii', 12, 16) !== 'IHDR'
  ) {
    throw new Error('o arquivo não é um PNG')
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

/**
 * Confere se a pasta tem exatamente os PNGs da lista, todos com 1440 × 900.
 * Arquivos que não são PNG (como o README.md do índice) são ignorados.
 *
 * @param {string} dir
 * @param {string[]} expected
 * @param {{ width: number, height: number }} [size]
 */
async function assertOutput(dir, expected, size = EXPECTED_SIZE) {
  let entries = []
  try {
    entries = await readdir(dir)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  const pngs = new Set(entries.filter((name) => name.endsWith('.png')))
  const problems = []

  for (const name of expected) {
    if (!pngs.has(name)) {
      problems.push(`faltando: ${name}`)
      continue
    }
    const { width, height } = readPngSize(await readFile(join(dir, name)))
    if (width !== size.width || height !== size.height) {
      problems.push(`tamanho errado: ${name} (${width}×${height})`)
    }
  }

  for (const name of pngs) {
    if (!expected.includes(name)) problems.push(`sobrando: ${name}`)
  }

  if (problems.length > 0) {
    throw new Error(`Prints fora do contrato:\n- ${problems.join('\n- ')}`)
  }
}

export { assertOutput, EXPECTED_SIZE, readPngSize }
