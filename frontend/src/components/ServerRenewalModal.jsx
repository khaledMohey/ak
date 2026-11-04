import { useEffect, useState } from 'react'
import { api, unwrapList } from '../api'
import { advanceByCycle, CYCLE_LABELS, lastPaymentText, money, todayISO } from '../dates'
import DueBadge from './DueBadge'
import Modal from './Modal'

function nextDate(project, duration) {
  return advanceByCycle(project.server_payment_due_date || todayISO(), duration)
}

function defaultsFor(project) {
  const duration = project.server_billing_cycle || 'yearly'
  return {
    paid_at: todayISO(),
    amount: project.last_server_payment_amount ?? '',
    duration,
    next_payment_date: nextDate(project, duration),
    notes: '',
  }
}

export default function ServerRenewalModal({ projectId, onClose, onChanged }) {
  const [project, setProject] = useState(null)
  const [history, setHistory] = useState([])
  const [form, setForm] = useState(null)
  const [nextTouched, setNextTouched] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    const [p, renewals] = await Promise.all([
      api(`/projects/${projectId}/`),
      api(`/server-renewals/?project=${projectId}`),
    ])
    setProject(p)
    setHistory(unwrapList(renewals))
    setForm(defaultsFor(p))
    setNextTouched(false)
  }

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [projectId])

  function changeDuration(duration) {
    setForm({
      ...form,
      duration,
      next_payment_date: nextTouched ? form.next_payment_date : nextDate(project, duration),
    })
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await api('/server-renewals/', {
        method: 'POST',
        body: { ...form, project: projectId },
      })
      await load()
      onChanged?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove(id) {
    if (!confirm('حذف هذه الحركة؟ لو كانت داخلة الخزنة هيتخصم مبلغها. ميعاد الدفع القادم مش هيرجع تلقائياً.')) return
    await api(`/server-renewals/${id}/`, { method: 'DELETE' })
    await load()
    onChanged?.()
  }

  return (
    <Modal title={project ? `السيرفر — ${project.title}` : 'السيرفر'} onClose={onClose} wide>
      {error && <div className="error">{error}</div>}
      {!project || !form ? (
        <div className="empty">جاري التحميل...</div>
      ) : (
        <>
          <div className="summary-grid">
            <div className="summary-item">
              <span>العميل</span>
              <strong>{project.client_name}</strong>
            </div>
            <div className="summary-item">
              <span>آخر مرة دفع</span>
              <strong>{lastPaymentText(project)}</strong>
            </div>
            <div className="summary-item">
              <span>مشترك قد إيه</span>
              <strong>{CYCLE_LABELS[project.server_billing_cycle]}</strong>
            </div>
            <div className="summary-item">
              <span>الدفع القادم للتجديد</span>
              <strong><DueBadge date={project.server_payment_due_date} /></strong>
            </div>
            <div className="summary-item">
              <span>مزود السيرفر</span>
              <strong>{project.server_provider || '—'}</strong>
            </div>
            <div className="summary-item">
              <span>إجمالي اللي دفعه</span>
              <strong>{money(project.server_total_paid)}</strong>
            </div>
          </div>

          <form className="section-card" onSubmit={save}>
            <h3>العميل دفع وجدد</h3>
            <div className="form-grid">
              <label>
                دفع إمتى
                <input type="date" value={form.paid_at} onChange={(e) => setForm({ ...form, paid_at: e.target.value })} required />
              </label>
              <label>
                دفع كام
                <input type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
              </label>
              <label>
                اشترك قد إيه
                <select value={form.duration} onChange={(e) => changeDuration(e.target.value)}>
                  {Object.entries(CYCLE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label>
                الدفع القادم للتجديد
                <input
                  type="date"
                  value={form.next_payment_date}
                  onChange={(e) => {
                    setNextTouched(true)
                    setForm({ ...form, next_payment_date: e.target.value })
                  }}
                  required
                />
              </label>
              <label className="full">
                ملاحظات
                <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="مثال: تحويل بنكي، فودافون كاش..." />
              </label>
            </div>
            <p className="hint">المبلغ هيدخل الخزنة تلقائياً، وميعاد الدفع القادم للمشروع هيتحدّث.</p>
            <div className="modal-actions">
              <button className="btn" type="submit" disabled={saving}>
                {saving ? 'جاري الحفظ...' : 'تسجيل الدفع'}
              </button>
            </div>
          </form>

          <h3 className="section-title">سجل الحركات</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>دفع إمتى</th>
                  <th>دفع كام</th>
                  <th>المدة</th>
                  <th>الدفع القادم</th>
                  <th>ملاحظات</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r.id}>
                    <td>{r.paid_at}</td>
                    <td>{money(r.amount)}</td>
                    <td>{CYCLE_LABELS[r.duration]}</td>
                    <td>{r.next_payment_date || '—'}</td>
                    <td>{r.notes || '—'}</td>
                    <td>
                      <button className="btn danger" type="button" onClick={() => remove(r.id)}>حذف</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!history.length && <div className="empty">لا توجد حركات مسجلة بعد</div>}
          </div>
        </>
      )}
    </Modal>
  )
}
