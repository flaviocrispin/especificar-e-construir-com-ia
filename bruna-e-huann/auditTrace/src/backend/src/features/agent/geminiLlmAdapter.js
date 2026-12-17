import { assertGenerateInput } from './basicAnswerer.js'

// Geração com o Gemini (plano §6.5). Implementa a mesma porta `generate` do
// modo básico. O corpo enviado não tem `tools` nem `toolConfig`: o modelo
// só devolve texto (princípio 2, CA8.2). O JSON devolvido passa pelo
// responseValidator, que troca qualquer resposta sem fonte válida pela
// recusa padrão (princípio 1).

const RESPONSE_SCHEMA = Object.freeze({
  type: 'OBJECT',
  properties: {
    answer: { type: 'STRING' },
    sourceIds: { type: 'ARRAY', items: { type: 'STRING' } },
    coverage: { type: 'STRING', enum: ['full', 'partial', 'none'] },
    suggestedRoute: { type: 'STRING' },
  },
  required: ['answer', 'sourceIds', 'coverage'],
})

function getTokenCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0
}

function createGeminiLlmAdapter({
  client,
  model,
  temperature = 0.2,
  maxOutputTokens = 1024,
  thinkingBudget,
} = {}) {
  if (!client || typeof client.generateContent !== 'function') {
    throw new TypeError('client.generateContent is required')
  }
  if (typeof model !== 'string' || model.trim() === '') {
    throw new TypeError('model must be a non-empty string')
  }

  return {
    async generate({ system, messages, signal } = {}) {
      assertGenerateInput({ system, messages, signal })

      const body = {
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map(({ role, content }) => ({
          role: role === 'assistant' ? 'model' : 'user',
          parts: [{ text: content }],
        })),
        generationConfig: {
          temperature,
          maxOutputTokens,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
          ...(thinkingBudget === undefined
            ? {}
            : { thinkingConfig: { thinkingBudget } }),
        },
      }

      const response = await client.generateContent(model, body, { signal })
      // Resposta bloqueada (promptFeedback.blockReason ou finishReason
      // SAFETY) vem sem partes: o texto vazio vira recusa no validador.
      const parts = response?.candidates?.[0]?.content?.parts
      const text = Array.isArray(parts)
        ? parts
            .map((part) => (typeof part?.text === 'string' ? part.text : ''))
            .join('')
        : ''

      return {
        text,
        usage: {
          inputTokens: getTokenCount(response?.usageMetadata?.promptTokenCount),
          outputTokens: getTokenCount(
            response?.usageMetadata?.candidatesTokenCount,
          ),
        },
      }
    },
  }
}

export { createGeminiLlmAdapter, RESPONSE_SCHEMA }
