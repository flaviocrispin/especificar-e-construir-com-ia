const SESSION_LIMIT = 30
const IP_WINDOW_MS = 60 * 60 * 1000
const DEFAULT_IP_LIMIT_PER_HOUR = 60
const DEFAULT_GLOBAL_DAILY_LIMIT = 500

class AgentRateLimitError extends Error {
  constructor(scope, message) {
    super(message)
    this.name = 'AgentRateLimitError'
    this.scope = scope
    this.code = `AGENT_${scope.toUpperCase()}_LIMIT`
  }
}

function readLimit(env, name, defaultValue) {
  const rawValue = env[name]
  if (rawValue === undefined) return defaultValue

  const value = Number(rawValue)
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new TypeError(`${name} must be a positive integer`)
  }
  return value
}

function createAgentLimiter({ env = process.env, now = Date.now } = {}) {
  const ipLimitPerHour = readLimit(
    env,
    'AGENT_IP_LIMIT_PER_HOUR',
    DEFAULT_IP_LIMIT_PER_HOUR,
  )
  const globalDailyLimit = readLimit(
    env,
    'AGENT_GLOBAL_DAILY_LIMIT',
    DEFAULT_GLOBAL_DAILY_LIMIT,
  )
  const sessionUsage = new Map()
  const ipUsage = new Map()
  let globalUsageDay = null
  let globalLlmCalls = 0

  function resetDailyUsageIfNeeded() {
    const currentDay = new Date(now()).toISOString().slice(0, 10)
    if (currentDay !== globalUsageDay) {
      globalUsageDay = currentDay
      globalLlmCalls = 0
    }
  }

  function pruneIpEvents(bucket, timestamp) {
    bucket.completed = bucket.completed.filter(
      (completedAt) => completedAt > timestamp - IP_WINDOW_MS,
    )
  }

  function reserveRequest({ sessionId, ip }) {
    if (typeof sessionId !== 'string' || sessionId.trim() === '') {
      throw new TypeError('sessionId must be a non-empty string')
    }
    if (typeof ip !== 'string' || ip.trim() === '') {
      throw new TypeError('ip must be a non-empty string')
    }

    const session = sessionUsage.get(sessionId) ?? { completed: 0, pending: 0 }
    const ipBucket = ipUsage.get(ip) ?? { completed: [], pending: 0 }
    pruneIpEvents(ipBucket, now())
    if (ipUsage.has(ip)) ipUsage.set(ip, ipBucket)

    if (session.completed + session.pending >= SESSION_LIMIT) {
      throw new AgentRateLimitError(
        'session',
        'Você atingiu o limite de 30 perguntas nesta sessão.',
      )
    }
    if (ipBucket.completed.length + ipBucket.pending >= ipLimitPerHour) {
      throw new AgentRateLimitError(
        'ip',
        'O limite de consultas deste endereço foi atingido. Tente novamente mais tarde.',
      )
    }

    session.pending += 1
    ipBucket.pending += 1
    sessionUsage.set(sessionId, session)
    ipUsage.set(ip, ipBucket)

    let settled = false
    return {
      commit() {
        if (settled) throw new Error('Request reservation is already settled')
        settled = true
        session.pending -= 1
        session.completed += 1
        ipBucket.pending -= 1
        pruneIpEvents(ipBucket, now())
        ipBucket.completed.push(now())
        return Math.max(0, SESSION_LIMIT - session.completed)
      },
      release() {
        if (settled) return
        settled = true
        session.pending -= 1
        ipBucket.pending -= 1
        if (session.pending === 0 && session.completed === 0) {
          sessionUsage.delete(sessionId)
        }
        pruneIpEvents(ipBucket, now())
        if (ipBucket.pending === 0 && ipBucket.completed.length === 0) {
          ipUsage.delete(ip)
        }
      },
    }
  }

  function recordLlmCall() {
    resetDailyUsageIfNeeded()
    if (globalLlmCalls >= globalDailyLimit) {
      throw new AgentRateLimitError(
        'global',
        'O assistente atingiu o limite diário de consultas. Tente novamente amanhã.',
      )
    }
    globalLlmCalls += 1
  }

  function getHealth() {
    resetDailyUsageIfNeeded()
    return {
      globalLimitReached: globalLlmCalls >= globalDailyLimit,
    }
  }

  return {
    getHealth,
    recordLlmCall,
    reserveRequest,
  }
}

export {
  AgentRateLimitError,
  createAgentLimiter,
  DEFAULT_GLOBAL_DAILY_LIMIT,
  DEFAULT_IP_LIMIT_PER_HOUR,
  IP_WINDOW_MS,
  SESSION_LIMIT,
}
