// Código anônimo do navegador usado na cota semanal do TraceBot
// (design.md §4.6). Fica em localStorage, separado da conversa: não é apagado
// ao trocar a identidade simulada nem ao reiniciar a sessão (CA6.10), e não
// carrega a identidade nem dados pessoais (CA9.3).
const AGENT_CLIENT_STORAGE_KEY = 'audittrace-agent-client'
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

let memoryClientId = null

function getDefaultStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function createDefaultId() {
  if (typeof globalThis.crypto?.randomUUID !== 'function') {
    throw new Error('crypto.randomUUID is required for the agent client ID.')
  }
  return globalThis.crypto.randomUUID()
}

function readStoredId(storage) {
  try {
    const value = storage?.getItem(AGENT_CLIENT_STORAGE_KEY)
    return typeof value === 'string' && UUID_PATTERN.test(value) ? value : null
  } catch {
    return null
  }
}

function getAgentClientId({
  storage = getDefaultStorage(),
  createId = createDefaultId,
} = {}) {
  const storedId = readStoredId(storage)
  if (storedId) return storedId

  const clientId = storage ? createId() : (memoryClientId ??= createId())
  try {
    storage?.setItem(AGENT_CLIENT_STORAGE_KEY, clientId)
  } catch {
    // Sem armazenamento disponível, o código vale só enquanto a página existir.
    memoryClientId = clientId
  }
  return clientId
}

export { AGENT_CLIENT_STORAGE_KEY, getAgentClientId }
