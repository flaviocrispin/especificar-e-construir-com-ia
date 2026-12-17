// Estado do provedor de IA em memória (plano §6.6), compartilhado entre
// embedding e geração:
//   - `ai`: pode chamar o Gemini;
//   - `cooldown`: a cota do provedor acabou (429) e só volta depois do
//     `retryAfterMs` informado pelo Google; enquanto isso, modo básico;
//   - `unavailable`: chave inválida, sem permissão ou modelo inexistente;
//     não se resolve sozinho, então vale até o processo reiniciar.

function createProviderState({ now = Date.now } = {}) {
  let cooldownUntil = 0
  let unavailableReason = null

  return {
    status() {
      if (unavailableReason) return 'unavailable'
      return now() < cooldownUntil ? 'cooldown' : 'ai'
    },
    markQuota(retryAfterMs) {
      const delay =
        Number.isFinite(retryAfterMs) && retryAfterMs >= 0
          ? retryAfterMs
          : 60_000
      cooldownUntil = Math.max(cooldownUntil, now() + delay)
    },
    markUnavailable(reason) {
      unavailableReason = reason
    },
    get unavailableReason() {
      return unavailableReason
    },
  }
}

export { createProviderState }
