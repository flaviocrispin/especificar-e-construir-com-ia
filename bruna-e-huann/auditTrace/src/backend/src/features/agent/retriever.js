function tokenize(value) {
  return (
    value
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLocaleLowerCase('pt-BR')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  )
}

function scoreDocuments(documents, queryTerms) {
  const tokenizedDocuments = documents.map(({ id, title, refs, text }) =>
    tokenize([id, title, ...(Array.isArray(refs) ? refs : []), text].join(' ')),
  )
  const documentFrequency = new Map()

  for (const terms of tokenizedDocuments) {
    for (const term of new Set(terms)) {
      documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1)
    }
  }

  const averageLength =
    tokenizedDocuments.reduce((sum, terms) => sum + terms.length, 0) /
    tokenizedDocuments.length
  const k1 = 1.2
  const b = 0.75

  return tokenizedDocuments.map((terms, index) => {
    const frequencies = new Map()
    for (const term of terms) {
      frequencies.set(term, (frequencies.get(term) ?? 0) + 1)
    }

    let score = 0
    for (const term of queryTerms) {
      const termFrequency = frequencies.get(term) ?? 0
      const frequency = documentFrequency.get(term) ?? 0
      if (termFrequency === 0 || frequency === 0) continue

      const inverseDocumentFrequency = Math.log(
        1 + (documents.length - frequency + 0.5) / (frequency + 0.5),
      )
      const lengthNormalization =
        k1 * (1 - b + b * (terms.length / averageLength))
      score +=
        inverseDocumentFrequency *
        ((termFrequency * (k1 + 1)) / (termFrequency + lengthNormalization))
    }

    return { document: documents[index], score, index }
  })
}

function retrieveKnowledge(documents, query, { limit = 5, minScore = 0 } = {}) {
  if (!Array.isArray(documents)) {
    throw new TypeError('documents must be an array')
  }
  if (typeof query !== 'string' || query.trim() === '') {
    throw new TypeError('query must be a non-empty string')
  }
  if (!Number.isInteger(limit) || limit < 1) {
    throw new TypeError('limit must be a positive integer')
  }
  if (!Number.isFinite(minScore) || minScore < 0) {
    throw new TypeError('minScore must be a non-negative number')
  }
  if (documents.length === 0) return []

  const queryTerms = [...new Set(tokenize(query))]
  if (queryTerms.length === 0) return []

  return scoreDocuments(documents, queryTerms)
    .filter(({ score }) => score > minScore)
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .slice(0, limit)
    .map(({ document, score }) => ({ ...document, score }))
}

export { retrieveKnowledge }
