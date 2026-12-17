import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_CHUNK_MAX_CHARS } from './agentConfig.js'

const DEFAULT_KNOWLEDGE_DIRECTORY = fileURLToPath(
  new URL('./knowledge/', import.meta.url),
)
const FRONTMATTER_FIELDS = new Set(['id', 'title', 'kind', 'refs', 'route'])
const KNOWLEDGE_KINDS = new Set(['rule', 'reference', 'faq'])

function documentError(filename, message) {
  return new Error(`${filename}: ${message}`)
}

function parseScalar(value, filename, field) {
  const trimmed = value.trim()
  if (!trimmed) {
    throw documentError(filename, `frontmatter field "${field}" is empty`)
  }

  if (trimmed.startsWith('"')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (typeof parsed !== 'string') throw new TypeError()
      return parsed
    } catch {
      throw documentError(filename, `frontmatter field "${field}" is invalid`)
    }
  }

  if (trimmed.startsWith("'")) {
    if (!trimmed.endsWith("'")) {
      throw documentError(filename, `frontmatter field "${field}" is invalid`)
    }
    return trimmed.slice(1, -1).replace(/''/g, "'")
  }

  return trimmed
}

function parseFrontmatter(source, filename) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!match) {
    throw documentError(filename, 'frontmatter block is missing or malformed')
  }

  const values = new Map()
  for (const line of match[1].split(/\r?\n/)) {
    const entry = line.match(/^([a-z][a-z0-9_-]*):\s*(.*?)\s*$/)
    if (!entry) {
      throw documentError(filename, `invalid frontmatter line "${line}"`)
    }

    const [, key, rawValue] = entry
    if (!FRONTMATTER_FIELDS.has(key)) {
      throw documentError(filename, `unknown frontmatter field "${key}"`)
    }
    if (values.has(key)) {
      throw documentError(filename, `duplicate frontmatter field "${key}"`)
    }

    if (key === 'refs') {
      let refs
      try {
        refs = JSON.parse(rawValue)
      } catch {
        throw documentError(
          filename,
          'frontmatter field "refs" must be an array',
        )
      }
      if (
        !Array.isArray(refs) ||
        refs.some((ref) => typeof ref !== 'string' || ref.trim() === '')
      ) {
        throw documentError(
          filename,
          'frontmatter field "refs" must contain non-empty strings',
        )
      }
      values.set(key, refs)
    } else {
      values.set(key, parseScalar(rawValue, filename, key))
    }
  }

  for (const field of FRONTMATTER_FIELDS) {
    if (!values.has(field)) {
      throw documentError(filename, `frontmatter field "${field}" is required`)
    }
  }

  const metadata = Object.fromEntries(values)
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(metadata.id)) {
    throw documentError(filename, 'frontmatter field "id" is invalid')
  }
  if (!metadata.title.trim()) {
    throw documentError(filename, 'frontmatter field "title" is empty')
  }
  if (!KNOWLEDGE_KINDS.has(metadata.kind)) {
    throw documentError(filename, 'frontmatter field "kind" is invalid')
  }
  if (
    !/^\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(
      metadata.route,
    )
  ) {
    throw documentError(filename, 'frontmatter field "route" is invalid')
  }

  return { metadata, body: source.slice(match[0].length).trim() }
}

function slugify(value) {
  return (
    value
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'secao'
  )
}

// Seção maior que `chunkMaxChars` é dividida por parágrafo, sem
// sobreposição, e cada parte repete o cabeçalho "## ..." (plano §6.3).
function splitByParagraph(text, heading, chunkMaxChars) {
  if (text.length <= chunkMaxChars) return [text]

  const body = text.slice(heading.length).trim()
  const paragraphs = body.split(/\n\s*\n/).map((paragraph) => paragraph.trim())
  const parts = []
  let current = []
  for (const paragraph of paragraphs.filter(Boolean)) {
    const candidate = `${heading}\n${[...current, paragraph].join('\n\n')}`
    if (current.length > 0 && candidate.length > chunkMaxChars) {
      parts.push(`${heading}\n${current.join('\n\n')}`)
      current = [paragraph]
    } else {
      current.push(paragraph)
    }
  }
  if (current.length > 0) parts.push(`${heading}\n${current.join('\n\n')}`)
  return parts
}

// Texto usado para gerar o embedding: o prefixo dá ao vetor o contexto que
// a seção sozinha não tem (uma seção "Condição" isolada não diz de qual
// regra é). O texto exibido nas Fontes continua sendo `text`.
function buildEmbeddingText({ id, title, refs }, sectionTitle, text) {
  return `${id} — ${title} › ${sectionTitle}\nReferências: ${refs.join(', ')}\n\n${text}`
}

function hashContent(value) {
  return createHash('sha256').update(value).digest('hex').slice(0, 16)
}

function splitSections(body, metadata, filename, chunkMaxChars) {
  const headings = [...body.matchAll(/^##[ \t]+(.+?)\s*$/gm)]
  if (headings.length === 0) {
    throw documentError(
      filename,
      'document must contain at least one "##" section',
    )
  }

  const usedChunkIds = new Set()
  function uniqueChunkId(baseId) {
    let chunkId = baseId
    for (let suffix = 2; usedChunkIds.has(chunkId); suffix += 1) {
      chunkId = `${baseId}-${suffix}`
    }
    usedChunkIds.add(chunkId)
    return chunkId
  }

  return headings.flatMap((heading, index) => {
    const start = heading.index
    const end = headings[index + 1]?.index ?? body.length
    const text = body.slice(start, end).trim()
    const sectionTitle = heading[1].trim()
    if (!text || !sectionTitle) {
      throw documentError(filename, 'document contains an empty section')
    }

    const headingLine = heading[0].trim()
    const baseChunkId = `${metadata.id}#${slugify(sectionTitle)}`
    return splitByParagraph(text, headingLine, chunkMaxChars).map(
      (partText) => {
        const embeddingText = buildEmbeddingText(
          metadata,
          sectionTitle,
          partText,
        )
        return {
          ...metadata,
          sectionIndex: index,
          sectionTitle,
          text: partText,
          chunkId: uniqueChunkId(baseChunkId),
          embeddingText,
          contentHash: hashContent(embeddingText),
        }
      },
    )
  })
}

function loadKnowledgeBase({
  directory = DEFAULT_KNOWLEDGE_DIRECTORY,
  chunkMaxChars = DEFAULT_CHUNK_MAX_CHARS,
} = {}) {
  if (!Number.isSafeInteger(chunkMaxChars) || chunkMaxChars < 1) {
    throw new TypeError('chunkMaxChars must be a positive integer')
  }
  const filenames = readdirSync(directory)
    .filter((filename) => filename.endsWith('.md'))
    .sort()

  if (filenames.length === 0) {
    throw new Error(`No Markdown knowledge documents found in ${directory}`)
  }

  const seenIds = new Set()
  return filenames.flatMap((filename) => {
    const source = readFileSync(join(directory, filename), 'utf8')
    const { metadata, body } = parseFrontmatter(source, filename)
    if (seenIds.has(metadata.id)) {
      throw documentError(filename, `duplicate document id "${metadata.id}"`)
    }
    seenIds.add(metadata.id)

    return splitSections(body, metadata, filename, chunkMaxChars)
  })
}

export { loadKnowledgeBase }
