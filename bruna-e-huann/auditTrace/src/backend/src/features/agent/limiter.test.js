import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AgentRateLimitError,
  createAgentLimiter,
  DEFAULT_GLOBAL_DAILY_LIMIT,
  DEFAULT_IP_LIMIT_PER_HOUR,
  SESSION_LIMIT,
} from './index.js'

test('configures IP and global quotas from environment with documented defaults', () => {
  const defaults = createAgentLimiter({ env: {} })
  assert.deepEqual(defaults.getHealth(), { globalLimitReached: false })
  assert.equal(DEFAULT_IP_LIMIT_PER_HOUR, 60)
  assert.equal(DEFAULT_GLOBAL_DAILY_LIMIT, 500)
  assert.equal(SESSION_LIMIT, 30)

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

test('session and IP reservations are debited only when committed', () => {
  let now = Date.UTC(2026, 11, 15, 12)
  const limiter = createAgentLimiter({
    env: { AGENT_IP_LIMIT_PER_HOUR: '1' },
    now: () => now,
  })
  const request = limiter.reserveRequest({
    sessionId: 'session-one',
    ip: '203.0.113.10',
  })

  assert.throws(
    () =>
      limiter.reserveRequest({
        sessionId: 'session-one',
        ip: '203.0.113.10',
      }),
    (error) =>
      error instanceof AgentRateLimitError && error.scope === 'ip',
  )
  request.release()

  const retry = limiter.reserveRequest({
    sessionId: 'session-one',
    ip: '203.0.113.10',
  })
  assert.equal(retry.commit(), SESSION_LIMIT - 1)
  assert.throws(
    () =>
      limiter.reserveRequest({
        sessionId: 'another-session',
        ip: '203.0.113.10',
      }),
    (error) =>
      error instanceof AgentRateLimitError && error.scope === 'ip',
  )

  now += 60 * 60 * 1000
  const afterWindow = limiter.reserveRequest({
    sessionId: 'another-session',
    ip: '203.0.113.10',
  })
  assert.equal(afterWindow.commit(), SESSION_LIMIT - 1)
})

test('enforces the session quota including concurrent reservations', () => {
  const limiter = createAgentLimiter({ env: {} })
  const reservations = Array.from({ length: SESSION_LIMIT }, (_, index) =>
    limiter.reserveRequest({
      sessionId: 'one-session',
      ip: `203.0.113.${index + 1}`,
    }),
  )

  assert.throws(
    () =>
      limiter.reserveRequest({
        sessionId: 'one-session',
        ip: '203.0.114.1',
      }),
    (error) =>
      error instanceof AgentRateLimitError && error.scope === 'session',
  )

  reservations.forEach((reservation) => reservation.release())
  const retried = limiter.reserveRequest({
    sessionId: 'one-session',
    ip: '203.0.114.1',
  })
  assert.equal(retried.commit(), SESSION_LIMIT - 1)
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
    (error) =>
      error instanceof AgentRateLimitError && error.scope === 'global',
  )

  now += 2_000
  assert.deepEqual(limiter.getHealth(), { globalLimitReached: false })
  limiter.recordLlmCall()
  assert.deepEqual(limiter.getHealth(), { globalLimitReached: true })
})
