import { daysUntil } from '../dates'

export default function DueBadge({ date, warnDays = 7 }) {
  if (!date) return <span className="muted">—</span>
  const days = daysUntil(date)

  let tone = ''
  let hint = ''
  if (days < 0) {
    tone = 'danger'
    hint = `متأخر ${-days} يوم`
  } else if (days === 0) {
    tone = 'warn'
    hint = 'اليوم'
  } else if (days <= warnDays) {
    tone = 'warn'
    hint = `بعد ${days} يوم`
  }

  return (
    <span className="due">
      <span>{date}</span>
      {hint && <span className={`badge ${tone}`}>{hint}</span>}
    </span>
  )
}
