import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AgentRateLimitError,
  createAgentLimiter,
  DEFAULT_GLOBAL_DAILY_LIMIT,
  DEFAULT_IP_LIMIT_PER_HOUR,
  DEFAULT_WEEKLY_LIMIT,
  WEEKLY_WINDOW_MS,
} from './index.js'

const DAY_MS = 24 * 60 * 60 * 1000

function isWeeklyLimit(error) {
  return error instanceof AgentRateLimitError && error.scope === 'weekly'
}

test('configures IP and global quotas from environment with documented defaults', () => {
  const defaults = createAgentLimiter({ env: {} })
  assert.deepEqual(defaults.getHealth(), { globalLimitReached: false })
  assert.equal(DEFAULT_IP_LIMIT_PER_HOUR, 60)
  assert.equal(DEFAULT_GLOBAL_DAILY_LIMIT, 500)

  const configured = createAgentLimiter({
    env: {
      AGENT_IP_LIMIT_PER_HOUR: '4',
      AGENT_GLOBAL_DAILY_LIMIT: '2',
    },
  })
  configured.recordLlmCall()
  configured.recordLlmCall()
  assert.deepEqual(configured.getHealth(), { globalLimitReached: true })
})

test('configures the weekly limit from AGENT_WEEKLY_LIMIT with a default of 150', () => {
  assert.equal(DEFAULT_WEEKLY_LIMIT, 150)
  assert.equal(WEEKLY_WINDOW_MS, 7 * DAY_MS)

  const defaults = createAgentLimiter({ env: {} })
  assert.deepEqual(defaults.getQuota('client-default'), {
    limit: 150,
    remaining: 150,
    resetsAt: null,
  })

  const configured = createAgentLimiter({ env: { AGENT_WEEKLY_LIMIT: '12' } })
  assert.equal(configured.getQuota('client-configured').limit, 12)

  assert.throws(
    () => createAgentLimiter({ env: { AGENT_WEEKLY_LIMIT: '0' } }),
    /AGENT_WEEKLY_LIMIT must be a positive integer/,
  )
})

test('rejects invalid quota configuration at construction', () => {
  assert.throws(
    () =>
      createAgentLimiter({
        env: { AGENT_IP_LIMIT_PER_HOUR: '0' },
      }),
    /AGENT_IP_LIMIT_PER_HOUR must be a positive integer/,
  )
  assert.throws(
    () =>
      createAgentLimiter({
        env: { AGENT_GLOBAL_DAILY_LIMIT: 'one hundred' },
      }),
    /AGENT_GLOBAL_DAILY_LIMIT must be a positive integer/,
  )
})

test('weekly quota counts per client and starts the window on the first committed question', () => {
  const start = Date.UTC(2026, 11, 16, 12)
  const limiter = createAgentLimiter({
    env: { AGENT_WEEKLY_LIMIT: '3' },
    now: () => start,
  })

  const released = limiter.reserveRequest({
    clientId: 'client-a',
    ip: '203.0.113.10',
  })
  released.release()
  assert.deepEqual(limiter.getQuota('client-a'), {
    limit: 3,
    remaining: 3,
    resetsAt: null,
  })

  const first = limiter.reserveRequest({
    clientId: 'client-a',
    ip: '203.0.113.10',
  })
  assert.equal(first.commit(), 2)
  assert.deepEqual(limiter.getQuota('client-a'), {
    limit: 3,
    remaining: 2,
    resetsAt: new Date(start + WEEKLY_WINDOW_MS).toISOString(),
  })

  // A different IP is still the same browser, so it shares the weekly quota.
  assert.equal(
    limiter
      .reserveRequest({ clientId: 'client-a', ip: '198.51.100.7' })
      .commit(),
    1,
  )

  // Another browser has its own quota.
  assert.equal(
    limiter
      .reserveRequest({ clientId: 'client-b', ip: '203.0.113.10' })
      .commit(),
    2,
  )

  const pending = limiter.reserveRequest({
    clientId: 'client-a',
    ip: '203.0.113.10',
  })
  assert.throws(
    () => limiter.reserveRequest({ clientId: 'client-a', ip: '203.0.113.10' }),
    (error) =>
      isWeeklyLimit(error) &&
      error.code === 'AGENT_WEEKLY_LIMIT' &&
      error.resetsAt === new Date(start + WEEKLY_WINDOW_MS).toISOString() &&
      /limite semanal de 3 perguntas/.test(error.message),
  )
  assert.equal(pending.commit(), 0)
})

test('weekly quota resets seven days after the first counted question', () => {
  const start = Date.UTC(2026, 11, 16, 9, 30)
  let now = start
  const limiter = createAgentLimiter({
    env: { AGENT_WEEKLY_LIMIT: '2' },
    now: () => now,
  })
  const resetsAt = new Date(start + WEEKLY_WINDOW_MS).toISOString()

  limiter.reserveRequest({ clientId: 'client-a', ip: '203.0.113.1' }).commit()
  now = start + 3 * DAY_MS
  limiter.reserveRequest({ clientId: 'client-a', ip: '203.0.113.2' }).commit()

  // The window keeps the date of the first question, not of the last one.
  assert.deepEqual(limiter.getQuota('client-a'), {
    limit: 2,
    remaining: 0,
    resetsAt,
  })

  now = start + WEEKLY_WINDOW_MS - 1
  assert.throws(
    () => limiter.reserveRequest({ clientId: 'client-a', ip: '203.0.113.3' }),
    isWeeklyLimit,
  )

  now = start + WEEKLY_WINDOW_MS
  assert.deepEqual(limiter.getQuota('client-a'), {
    limit: 2,
    remaining: 2,
    resetsAt: null,
  })

  now += DAY_MS
  assert.equal(
    limiter
      .reserveRequest({ clientId: 'client-a', ip: '203.0.113.4' })
      .commit(),
    1,
  )
  assert.equal(
    limiter.getQuota('client-a').resetsAt,
    new Date(now + WEEKLY_WINDOW_MS).toISOString(),
  )
})

test('getQuota reads remaining and resetsAt without debiting', () => {
  const limiter = createAgentLimiter({ env: { AGENT_WEEKLY_LIMIT: '1' } })

  for (let index = 0; index < 5; index += 1) {
    assert.deepEqual(limiter.getQuota('client-reader'), {
      limit: 1,
      remaining: 1,
      resetsAt: null,
    })
  }
  assert.equal(
    limiter
      .reserveRequest({ clientId: 'client-reader', ip: '203.0.113.10' })
      .commit(),
    0,
  )

  assert.throws(
    () => limiter.getQuota(''),
    /clientId must be a non-empty string/,
  )
  assert.throws(
    () => limiter.reserveRequest({ clientId: ' ', ip: '203.0.113.10' }),
    /clientId must be a non-empty string/,
  )
})

test('weekly and IP reservations are debited only when committed', () => {
  let now = Date.UTC(2026, 11, 15, 12)
  const limiter = createAgentLimiter({
    env: { AGENT_IP_LIMIT_PER_HOUR: '1' },
    now: () => now,
  })
  const request = limiter.reserveRequest({
    clientId: 'client-one',
    ip: '203.0.113.10',
  })

  assert.throws(
    () =>
      limiter.reserveRequest({
        clientId: 'client-one',
        ip: '203.0.113.10',
      }),
    (error) => error instanceof AgentRateLimitError && error.scope === 'ip',
  )
  request.release()

  const retry = limiter.reserveRequest({
    clientId: 'client-one',
    ip: '203.0.113.10',
  })
  assert.equal(retry.commit(), DEFAULT_WEEKLY_LIMIT - 1)
  assert.throws(
    () =>
      limiter.reserveRequest({
        clientId: 'another-client',
        ip: '203.0.113.10',
      }),
    (error) => error instanceof AgentRateLimitError && error.scope === 'ip',
  )

  now += 60 * 60 * 1000
  const afterWindow = limiter.reserveRequest({
    clientId: 'another-client',
    ip: '203.0.113.10',
  })
  assert.equal(afterWindow.commit(), DEFAULT_WEEKLY_LIMIT - 1)
})

test('enforces the weekly quota including concurrent reservations', () => {
  const limiter = createAgentLimiter({ env: { AGENT_WEEKLY_LIMIT: '5' } })
  const reservations = Array.from({ length: 5 }, (_, index) =>
    limiter.reserveRequest({
      clientId: 'one-client',
      ip: `203.0.113.${index + 1}`,
    }),
  )

  assert.throws(
    () =>
      limiter.reserveRequest({
        clientId: 'one-client',
        ip: '203.0.114.1',
      }),
    isWeeklyLimit,
  )

  reservations.forEach((reservation) => reservation.release())
  const retried = limiter.reserveRequest({
    clientId: 'one-client',
    ip: '203.0.114.1',
  })
  assert.equal(retried.commit(), 4)
})

test('counts actual LLM calls toward the global UTC-day cap and resets the next day', () => {
  let now = Date.UTC(2026, 11, 15, 23, 59, 59)
  const limiter = createAgentLimiter({
    env: { AGENT_GLOBAL_DAILY_LIMIT: '1' },
    now: () => now,
  })

  limiter.recordLlmCall()
  assert.deepEqual(limiter.getHealth(), { globalLimitReached: true })
  assert.throws(
    () => limiter.recordLlmCall(),
    (error) => error instanceof AgentRateLimitError && error.scope === 'global',
  )

  now += 2_000
  assert.deepEqual(limiter.getHealth(), { globalLimitReached: false })
  limiter.recordLlmCall()
  assert.deepEqual(limiter.getHealth(), { globalLimitReached: true })
})
