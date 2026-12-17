// Textos da cota semanal do TraceBot (spec CA6.3, CA6.4 e CA6.11). As funções
// são puras e recebem `now`, para que o painel e os testes usem o mesmo relógio.
const DEFAULT_WEEKLY_LIMIT = 150
const QUOTA_WARNING_THRESHOLD = 15
const DAY_MS = 24 * 60 * 60 * 1000

function getDaysUntil(resetsAt, now = new Date()) {
  const resetTime = Date.parse(resetsAt)
  if (Number.isNaN(resetTime)) return null
  return Math.max(1, Math.ceil((resetTime - now.getTime()) / DAY_MS))
}

function formatDays(days) {
  return days === 1 ? '1 dia' : `${days} dias`
}

function formatQuotaCounter({
  remaining,
  limit = DEFAULT_WEEKLY_LIMIT,
  resetsAt = null,
  now = new Date(),
}) {
  const shownRemaining = Number.isSafeInteger(remaining) ? remaining : '—'
  const counter = `${shownRemaining} de ${limit} perguntas restantes nesta semana`
  const days = resetsAt ? getDaysUntil(resetsAt, now) : null
  return days === null ? counter : `${counter} · renova em ${formatDays(days)}`
}

function formatWeeklyLimitNotice({
  limit = DEFAULT_WEEKLY_LIMIT,
  resetsAt = null,
  now = new Date(),
}) {
  const notice = `Limite semanal de ${limit} perguntas atingido.`
  const days = resetsAt ? getDaysUntil(resetsAt, now) : null
  return days === null ? notice : `${notice} Renova em ${formatDays(days)}.`
}

function isQuotaWarning(remaining) {
  return Number.isSafeInteger(remaining) && remaining <= QUOTA_WARNING_THRESHOLD
}

export {
  DEFAULT_WEEKLY_LIMIT,
  formatQuotaCounter,
  formatWeeklyLimitNotice,
  isQuotaWarning,
  QUOTA_WARNING_THRESHOLD,
}
