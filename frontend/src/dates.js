export const CYCLE_MONTHS = { monthly: 1, quarterly: 3, semiannual: 6, yearly: 12 }

export const CYCLE_LABELS = {
  monthly: 'شهر',
  quarterly: '3 شهور',
  semiannual: '6 شهور',
  yearly: 'سنة',
}

const pad = (n) => String(n).padStart(2, '0')

export function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function addMonths(iso, months) {
  const [y, m, d] = iso.split('-').map(Number)
  const index = m - 1 + months
  const year = y + Math.floor(index / 12)
  const month = (index % 12) + 1
  const lastDay = new Date(year, month, 0).getDate()
  return `${year}-${pad(month)}-${pad(Math.min(d, lastDay))}`
}

export function advanceByCycle(iso, cycle) {
  return addMonths(iso || todayISO(), CYCLE_MONTHS[cycle] || 12)
}

export function daysUntil(iso) {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  const target = Date.UTC(y, m - 1, d)
  const [ty, tm, td] = todayISO().split('-').map(Number)
  return Math.round((target - Date.UTC(ty, tm - 1, td)) / 86400000)
}

export const money = (value) => Number(value || 0).toLocaleString('ar-EG')

export function lastPaymentText(project) {
  if (!project.last_server_payment_at) return '—'
  return `${money(project.last_server_payment_amount)} — ${project.last_server_payment_at}`
}
