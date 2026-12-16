import { readFile } from 'node:fs/promises'

const SECTION_HEADING = /^##\s+Lista de prints\b/

/**
 * Lê a tabela "Lista de prints" da spec e devolve os nomes de arquivo,
 * na ordem da tabela. A tabela é o contrato entre as trilhas.
 *
 * @param {string} specPath
 * @returns {Promise<string[]>}
 */
async function readScreenList(specPath) {
  const lines = (await readFile(specPath, 'utf8')).split(/\r?\n/)
  const start = lines.findIndex((line) => SECTION_HEADING.test(line))
  if (start === -1) {
    throw new Error('seção Lista de prints não encontrada na spec')
  }

  const screens = []
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) break
    if (!line.startsWith('|')) continue

    const fileCell = line.split('|')[2]?.trim() ?? ''
    const match = /^`([^`]+\.png)`$/.exec(fileCell)
    if (match) screens.push(match[1])
  }

  if (screens.length === 0) {
    throw new Error('a seção Lista de prints não tem nenhum arquivo PNG')
  }
  return screens
}

export { readScreenList }
