import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadKnowledgeBase, retrieveKnowledge } from './index.js'

const KNOWLEDGE_DIRECTORY = fileURLToPath(new URL('./knowledge/', import.meta.url))

function withKnowledgeDirectory(run) {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'audittrace-agent-'))
  try {
    run(directory)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

function writeDocument(
  directory,
  filename,
  { id = 'R01', frontmatter = '', body = '## Conteúdo\nTexto de regra.' } = {},
) {
  const metadata =
    frontmatter ||
    `id: ${id}\ntitle: Regra ${id}\nkind: rule\nrefs: ["Política interna"]\nroute: /politicas-e-padroes`
  writeFileSync(
    path.join(directory, filename),
    `---\n${metadata}\n---\n\n${body}\n`,
  )
}

test('loads validated rules and ISO reference sections from the knowledge base', () => {
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })

  assert.deepEqual(
    [...new Set(knowledge.map(({ id }) => id))],
    ['R01', 'R02', 'R03', 'R04', 'ISO27001-REFERENCIAS'],
  )
  assert.ok(knowledge.length > 4)
  assert.ok(
    knowledge.every(
      ({ id, title, kind, refs, route, sectionTitle, text }) =>
        title &&
        (kind === 'rule' || id === 'ISO27001-REFERENCIAS') &&
        Array.isArray(refs) &&
        route === '/politicas-e-padroes' &&
        sectionTitle &&
        text.startsWith('## '),
    ),
  )

  const isoReference = knowledge.find(
    ({ id }) => id === 'ISO27001-REFERENCIAS',
  )
  assert.equal(isoReference.kind, 'reference')
  assert.match(isoReference.text, /A\.8\.15/)
  assert.match(isoReference.text, /sem vinculá-lo a uma regra específica/)

  const r02 = knowledge.find(
    ({ id, sectionTitle }) => id === 'R02' && sectionTitle === 'Comportamento',
  )
  assert.match(r02.text, /HTTP 409/)
})

test('rejects invalid frontmatter and duplicate document IDs', () => {
  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'invalid.md', {
      frontmatter:
        'id: R01\ntitle: Regra R01\nkind: unknown\nrefs: []\nroute: /politicas-e-padroes',
    })
    assert.throws(
      () => loadKnowledgeBase({ directory }),
      /invalid\.md: frontmatter field "kind" is invalid/,
    )
  })

  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'first.md', { id: 'R01' })
    writeDocument(directory, 'second.md', { id: 'R01' })
    assert.throws(
      () => loadKnowledgeBase({ directory }),
      /duplicate document id "R01"/,
    )
  })
})

test('rejects malformed or incomplete frontmatter and missing sections', () => {
  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'missing-field.md', {
      frontmatter: 'id: R01\ntitle: Regra R01\nkind: rule\nrefs: []',
    })
    assert.throws(
      () => loadKnowledgeBase({ directory }),
      /frontmatter field "route" is required/,
    )
  })

  withKnowledgeDirectory((directory) => {
    writeDocument(directory, 'no-section.md', { body: 'Texto sem seção.' })
    assert.throws(
      () => loadKnowledgeBase({ directory }),
      /must contain at least one "##" section/,
    )
  })
})

test('BM25 ranks relevant Portuguese sections and honors limit and minimum score', () => {
  const knowledge = loadKnowledgeBase({ directory: KNOWLEDGE_DIRECTORY })
  assert.equal(retrieveKnowledge(knowledge, 'R02')[0].id, 'R02')
  const results = retrieveKnowledge(
    knowledge,
    'Como funciona a segregação quando o solicitante tenta aprovar a própria compra?',
    { limit: 3 },
  )

  assert.equal(results.length, 3)
  assert.equal(results[0].id, 'R02')
  assert.equal(results[0].sectionTitle, 'Condição')
  assert.ok(results[0].score > results[1].score)
  assert.deepEqual(
    retrieveKnowledge(knowledge, 'termo inexistente xyzzynotfound'),
    [],
  )
  assert.deepEqual(
    retrieveKnowledge(knowledge, 'segregação', { minScore: 100 }),
    [],
  )
})

test('validates retriever inputs', () => {
  assert.throws(
    () => retrieveKnowledge([], ''),
    /query must be a non-empty string/,
  )
  assert.throws(
    () => retrieveKnowledge([], 'regra', { limit: 0 }),
    /limit must be a positive integer/,
  )
  assert.throws(
    () => retrieveKnowledge([], 'regra', { minScore: -1 }),
    /minScore must be a non-negative number/,
  )
})
