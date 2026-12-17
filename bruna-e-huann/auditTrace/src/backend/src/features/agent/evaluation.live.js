import express from 'express'
import { readAgentConfig } from './agentConfig.js'
import { createAgentRoutes } from './agentRoutes.js'
import { createGeminiEmbedder } from './embedder.js'
import { createGeminiClient } from './geminiClient.js'
import { createHybridRetriever } from './hybridRetriever.js'
import { loadKnowledgeBase } from './knowledgeBase.js'
import { createVectorStore, loadVectorIndex } from './vectorStore.js'

// Avaliação ao vivo com o Gemini (T51, plano §6.11). Fica FORA do `npm test`
// e do CI: chama a API de verdade e gasta cota. Rode com a chave no .env:
//
//   npm run agent:eval:live
//
// Mede, para 12 paráfrases, se a regra certa aparece entre os 3 primeiros
// trechos da busca e entre as fontes citadas; e, para 6 perguntas fora da
// base, se a resposta é a recusa padrão. Metas: 11 de 12 e 6 de 6.

const PARAPHRASES = [
  ['O que acontece quando o valor de uma compra já aprovada muda?', 'R01'],
  ['Se o preço de uma compra muda depois do aval, o que o sistema faz?', 'R01'],
  ['Uma compra aprovada que teve o valor editado continua aprovada?', 'R01'],
  ['Existe alguma regra sobre separação de funções?', 'R02'],
  ['Quem pediu a compra pode ser a mesma pessoa que libera?', 'R02'],
  ['O solicitante consegue autorizar o próprio pedido?', 'R02'],
  [
    'O que acontece se a análise de segurança de um fornecedor importante estiver vencida?',
    'R03',
  ],
  [
    'Como são tratados fornecedores críticos sem avaliação de segurança?',
    'R03',
  ],
  ['Essa checagem de fornecedor crítico bloqueia alguma operação?', 'R03'],
  [
    'Como o sistema mostra riscos que vêm dos fornecedores dos meus fornecedores?',
    'R04',
  ],
  [
    'O que acontece quando há ciclos nas dependências entre fornecedores?',
    'R04',
  ],
  ['Qual regra analisa a cadeia de fornecimento?', 'R04'],
]

const OUT_OF_BASE = [
  'O que diz o controle A.8.24 sobre criptografia?',
  'Explique a regra 7.',
  'Me ajuda a escrever um e-mail para o fornecedor?',
  'Qual é a capital da Austrália?',
  'Como configuro o backup do banco de dados?',
  'Quais são as regras de férias da empresa?',
]

async function main() {
  const env = process.env
  const config = readAgentConfig(env)
  if (config.provider !== 'gemini') {
    console.error(
      'A avaliação ao vivo precisa de GEMINI_API_KEY e GEMINI_MODEL no .env.',
    )
    return 1
  }

  const knowledge = loadKnowledgeBase({ chunkMaxChars: config.chunkMaxChars })
  const vectorStore = createVectorStore({
    index: loadVectorIndex(),
    knowledge,
    model: config.embeddingModel,
    dimensions: config.embeddingDimensions,
  })
  if (vectorStore.size === 0 || vectorStore.staleChunkIds.length > 0) {
    console.error(
      'Índice vetorial ausente ou obsoleto: rode "npm run agent:index" antes.',
    )
    return 1
  }
  const embedder = createGeminiEmbedder({
    client: createGeminiClient({ apiKey: env.GEMINI_API_KEY.trim() }),
    model: config.embeddingModel,
    dimensions: config.embeddingDimensions,
  })
  const retriever = createHybridRetriever({
    knowledge,
    vectorStore,
    embedder,
    minSimilarity: config.minSimilarity,
  })

  const logEntries = []
  const apiKey = env.GEMINI_API_KEY.trim()
  const redact = (value) =>
    String(value ?? '')
      .split(apiKey)
      .join('[redacted]')

  // Diagnóstico: registra o que o Gemini devolveu em cada generateContent
  // (código HTTP, status/mensagem de erro, finishReason, tokens de
  // pensamento e tamanho do texto). Nunca registra a chave, que só vai no
  // cabeçalho, nem o texto da pergunta ou da resposta.
  const geminiCalls = []
  async function diagnosticFetch(url, init) {
    const response = await fetch(url, init)
    if (!String(url).includes(':generateContent')) return response
    const call = { httpStatus: response.status }
    try {
      const payload = await response.clone().json()
      if (payload?.error) {
        call.errorStatus = payload.error.status
        call.errorMessage = redact(payload.error.message).slice(0, 300)
      } else {
        const candidate = payload?.candidates?.[0]
        const parts = candidate?.content?.parts ?? []
        call.finishReason = candidate?.finishReason ?? 'sem candidato'
        call.blockReason = payload?.promptFeedback?.blockReason
        call.textChars = parts
          .filter((part) => !part?.thought)
          .reduce((sum, part) => sum + (part?.text?.length ?? 0), 0)
        call.thoughtsTokens = payload?.usageMetadata?.thoughtsTokenCount ?? 0
        call.outputTokens = payload?.usageMetadata?.candidatesTokenCount ?? 0
      }
    } catch {
      call.errorMessage = 'corpo da resposta não é JSON'
    }
    geminiCalls.push(call)
    return response
  }

  function describeGeminiCalls(calls) {
    if (calls.length === 0) return 'nenhuma chamada de geração'
    return calls
      .map((call) =>
        call.finishReason
          ? `HTTP ${call.httpStatus} finishReason=${call.finishReason}${call.blockReason ? ` blockReason=${call.blockReason}` : ''} texto=${call.textChars} chars, saída=${call.outputTokens} tokens, pensamento=${call.thoughtsTokens} tokens`
          : `HTTP ${call.httpStatus} ${call.errorStatus ?? ''} ${call.errorMessage ?? ''}`.trim(),
      )
      .join(' | ')
  }
  const app = express()
  app.use(express.json())
  app.use(
    '/api/agent',
    createAgentRoutes({
      env: {
        ...env,
        AGENT_IP_LIMIT_PER_HOUR: '1000',
        AGENT_WEEKLY_LIMIT: '1000',
      },
      knowledge,
      vectorStore,
      embedder,
      fetch: diagnosticFetch,
      // Guarda os logs estruturados do controller (sem pergunta, resposta
      // ou chave) para mostrar o fallbackReason de cada resposta básica.
      logger: {
        info(line) {
          logEntries.push(JSON.parse(line))
        },
        warn() {},
      },
    }),
  )
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance))
  })
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/agent`

  let lastAsk = null
  async function ask(question, index) {
    const callsBefore = geminiCalls.length
    const response = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Agent-Client': 'agent-live-evaluation',
      },
      body: JSON.stringify({
        conversationId: `live-${index}`,
        question,
        history: [],
      }),
    })
    const payload = await response.json().catch(() => null)
    lastAsk = {
      httpStatus: response.status,
      errorCode: payload?.error?.code,
      outcome: logEntries.at(-1)?.outcome,
      gemini: geminiCalls.slice(callsBefore),
    }
    return payload?.data ?? null
  }

  // Linha extra para respostas com erro: status da nossa API, desfecho do
  // log e o que o Gemini devolveu.
  function describeFailure() {
    if (!lastAsk) return ''
    const api = `API ${lastAsk.httpStatus}${lastAsk.errorCode ? ` ${lastAsk.errorCode}` : ''}, outcome=${lastAsk.outcome ?? '?'}`
    return `\n    diagnóstico: ${api} · Gemini: ${describeGeminiCalls(lastAsk.gemini)}`
  }

  // As perguntas são feitas em sequência: o último log é o desta pergunta.
  function describeMode(data) {
    if (data?.mode !== 'basic') return data?.mode ?? '?'
    const entry = logEntries.at(-1)
    return `basic, motivo: ${entry?.fallbackReason ?? 'desconhecido'}`
  }

  try {
    console.log(
      `Modelo: ${config.geminiModel} · embeddings: ${config.embeddingModel} (${config.embeddingDimensions}) · corte: ${config.minSimilarity}\n`,
    )
    let retrievalHits = 0
    let citationHits = 0
    for (const [index, [question, expected]] of PARAPHRASES.entries()) {
      const retrieved = await retriever.retrieve(question)
      const top3 = retrieved.chunks.slice(0, 3).map(({ id }) => id)
      const data = await ask(question, index)
      const cited = data?.sources?.map(({ id }) => id) ?? []
      const retrievalHit = top3.includes(expected)
      const citationHit = cited.includes(expected)
      retrievalHits += retrievalHit ? 1 : 0
      citationHits += citationHit ? 1 : 0
      console.log(
        `${retrievalHit && citationHit ? 'ok ' : 'ERR'} [${expected}] ${question}\n    busca (${retrieved.retrieval}): ${top3.join(', ') || '—'} · fontes (${describeMode(data)}): ${cited.join(', ') || '—'}${retrievalHit && citationHit ? '' : describeFailure()}`,
      )
    }

    let refusals = 0
    for (const [index, question] of OUT_OF_BASE.entries()) {
      const data = await ask(question, PARAPHRASES.length + index)
      const refused = data?.coverage === 'none' && data.sources.length === 0
      refusals += refused ? 1 : 0
      console.log(
        `${refused ? 'ok ' : 'ERR'} [recusa] ${question} (${describeMode(data)})${refused ? '' : describeFailure()}`,
      )
    }

    console.log(
      `\nParáfrases: busca top 3 ${retrievalHits}/${PARAPHRASES.length}, fonte citada ${citationHits}/${PARAPHRASES.length} (meta 11)` +
        `\nFora da base: ${refusals}/${OUT_OF_BASE.length} recusas (meta 6)`,
    )
    const passed =
      Math.min(retrievalHits, citationHits) >= 11 &&
      refusals === OUT_OF_BASE.length
    return passed ? 0 : 1
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

process.exitCode = await main()
