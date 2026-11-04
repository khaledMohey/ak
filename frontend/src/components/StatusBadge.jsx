const map = {
  in_progress: ['جارٍ', 'info'],
  delivered: ['مسلّم', 'ok'],
  on_hold: ['متوقف', 'warn'],
  active: ['نشط', 'ok'],
  expiring: ['قارب على الانتهاء', 'warn'],
  expired: ['منتهي', 'danger'],
  cancelled: ['ملغي', ''],
  pending: ['معلق', 'info'],
  paid: ['مدفوع', 'ok'],
  overdue: ['متأخر', 'danger'],
  income: ['وارد', 'ok'],
  expense: ['صادر', 'danger'],
}

export default function StatusBadge({ status }) {
  const [label, tone] = map[status] || [status, '']
  return <span className={`badge ${tone}`}>{label}</span>
}
