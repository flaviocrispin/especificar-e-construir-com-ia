import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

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

function splitSections(body, metadata, filename) {
  const headings = [...body.matchAll(/^##[ \t]+(.+?)\s*$/gm)]
  if (headings.length === 0) {
    throw documentError(
      filename,
      'document must contain at least one "##" section',
    )
  }

  return headings.map((heading, index) => {
    const start = heading.index
    const end = headings[index + 1]?.index ?? body.length
    const text = body.slice(start, end).trim()
    const sectionTitle = heading[1].trim()
    if (!text || !sectionTitle) {
      throw documentError(filename, 'document contains an empty section')
    }

    return {
      ...metadata,
      sectionIndex: index,
      sectionTitle,
      text,
    }
  })
}

function loadKnowledgeBase({ directory = DEFAULT_KNOWLEDGE_DIRECTORY } = {}) {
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

    return splitSections(body, metadata, filename)
  })
}

export { loadKnowledgeBase }
