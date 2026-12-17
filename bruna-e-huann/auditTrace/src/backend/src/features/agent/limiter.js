const DEFAULT_WEEKLY_LIMIT = 150
const WEEKLY_WINDOW_MS = 7 * 24 * 60 * 60 * 1000
const IP_WINDOW_MS = 60 * 60 * 1000
const DEFAULT_IP_LIMIT_PER_HOUR = 60
const DEFAULT_GLOBAL_DAILY_LIMIT = 500

class AgentRateLimitError extends Error {
  constructor(scope, message, { resetsAt = null } = {}) {
    super(message)
    this.name = 'AgentRateLimitError'
    this.scope = scope
    this.code = `AGENT_${scope.toUpperCase()}_LIMIT`
    this.resetsAt = resetsAt
  }
}

function assertClientId(clientId) {
  if (typeof clientId !== 'string' || clientId.trim() === '') {
    throw new TypeError('clientId must be a non-empty string')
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
  const weeklyLimit = readLimit(env, 'AGENT_WEEKLY_LIMIT', DEFAULT_WEEKLY_LIMIT)
  // Weekly usage per anonymous browser ID. The window starts on the first
  // committed question and lasts seven days (design.md §4.6). It lives in
  // memory on purpose: the agent feature has no write path to a database.
  const weeklyUsage = new Map()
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

  function getWeeklyBucket(clientId, timestamp) {
    const bucket = weeklyUsage.get(clientId) ?? {
      windowStart: null,
      completed: 0,
      pending: 0,
    }
    if (
      bucket.windowStart !== null &&
      timestamp >= bucket.windowStart + WEEKLY_WINDOW_MS
    ) {
      bucket.windowStart = null
      bucket.completed = 0
    }
    return bucket
  }

  function getResetsAt(bucket) {
    return bucket.windowStart === null
      ? null
      : new Date(bucket.windowStart + WEEKLY_WINDOW_MS).toISOString()
  }

  function getQuota(clientId) {
    assertClientId(clientId)
    const bucket = getWeeklyBucket(clientId, now())
    if (
      weeklyUsage.has(clientId) &&
      bucket.windowStart === null &&
      bucket.pending === 0
    ) {
      weeklyUsage.delete(clientId)
    }
    return {
      limit: weeklyLimit,
      remaining: Math.max(0, weeklyLimit - bucket.completed),
      resetsAt: getResetsAt(bucket),
    }
  }

  function pruneIpEvents(bucket, timestamp) {
    bucket.completed = bucket.completed.filter(
      (completedAt) => completedAt > timestamp - IP_WINDOW_MS,
    )
  }

  function reserveRequest({ clientId, ip }) {
    assertClientId(clientId)
    if (typeof ip !== 'string' || ip.trim() === '') {
      throw new TypeError('ip must be a non-empty string')
    }

    const timestamp = now()
    const weekly = getWeeklyBucket(clientId, timestamp)
    const ipBucket = ipUsage.get(ip) ?? { completed: [], pending: 0 }
    pruneIpEvents(ipBucket, timestamp)
    if (ipUsage.has(ip)) ipUsage.set(ip, ipBucket)

    if (weekly.completed + weekly.pending >= weeklyLimit) {
      throw new AgentRateLimitError(
        'weekly',
        `Você atingiu o limite semanal de ${weeklyLimit} perguntas.`,
        { resetsAt: getResetsAt(weekly) },
      )
    }
    if (ipBucket.completed.length + ipBucket.pending >= ipLimitPerHour) {
      throw new AgentRateLimitError(
        'ip',
        'O limite de consultas deste endereço foi atingido. Tente novamente mais tarde.',
      )
    }

    weekly.pending += 1
    ipBucket.pending += 1
    weeklyUsage.set(clientId, weekly)
    ipUsage.set(ip, ipBucket)

    let settled = false
    return {
      commit() {
        if (settled) throw new Error('Request reservation is already settled')
        settled = true
        const committedAt = now()
        weekly.pending -= 1
        if (weekly.windowStart === null) weekly.windowStart = committedAt
        weekly.completed += 1
        ipBucket.pending -= 1
        pruneIpEvents(ipBucket, committedAt)
        ipBucket.completed.push(committedAt)
        return Math.max(0, weeklyLimit - weekly.completed)
      },
      release() {
        if (settled) return
        settled = true
        weekly.pending -= 1
        ipBucket.pending -= 1
        if (weekly.pending === 0 && weekly.windowStart === null) {
          weeklyUsage.delete(clientId)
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
    getQuota,
    recordLlmCall,
    reserveRequest,
  }
}

export {
  AgentRateLimitError,
  createAgentLimiter,
  DEFAULT_GLOBAL_DAILY_LIMIT,
  DEFAULT_IP_LIMIT_PER_HOUR,
  DEFAULT_WEEKLY_LIMIT,
  IP_WINDOW_MS,
  WEEKLY_WINDOW_MS,
}
