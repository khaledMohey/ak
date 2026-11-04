import { useEffect, useState } from 'react'
import { api, unwrapList } from '../api'
import { advanceByCycle, CYCLE_LABELS, lastPaymentText, money } from '../dates'
import DueBadge from '../components/DueBadge'
import Modal from '../components/Modal'
import ServerRenewalModal from '../components/ServerRenewalModal'
import StatusBadge from '../components/StatusBadge'

const empty = {
  client: '',
  title: '',
  details: '',
  total_amount: '',
  delivery_date: '',
  status: 'in_progress',
  server_provider: '',
  server_billing_cycle: 'yearly',
  last_server_payment_at: '',
  last_server_payment_amount: '',
  server_payment_due_date: '',
  add_last_payment_to_vault: false,
}

export default function Projects() {
  const [items, setItems] = useState([])
  const [clients, setClients] = useState([])
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [open, setOpen] = useState(false)
  const [nextTouched, setNextTouched] = useState(false)
  const [serverProjectId, setServerProjectId] = useState(null)
  const [error, setError] = useState('')

  async function load() {
    const [projects, clientList] = await Promise.all([api('/projects/'), api('/clients/')])
    setItems(unwrapList(projects))
    setClients(unwrapList(clientList))
  }

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [])

  function openCreate() {
    setEditing(null)
    setForm(empty)
    setNextTouched(false)
    setOpen(true)
  }

  function updateServer(patch) {
    const next = { ...form, ...patch }
    if (!nextTouched && next.last_server_payment_at) {
      next.server_payment_due_date = advanceByCycle(next.last_server_payment_at, next.server_billing_cycle)
    }
    setForm(next)
  }

  function openEdit(item) {
    setEditing(item)
    setForm({
      client: item.client,
      title: item.title,
      details: item.details || '',
      total_amount: item.total_amount,
      delivery_date: item.delivery_date || '',
      status: item.status,
      server_provider: item.server_provider || '',
      server_billing_cycle: item.server_billing_cycle || 'yearly',
      last_server_payment_at: item.last_server_payment_at || '',
      last_server_payment_amount: item.last_server_payment_amount ?? '',
      server_payment_due_date: item.server_payment_due_date || '',
      add_last_payment_to_vault: false,
    })
    setNextTouched(false)
    setOpen(true)
  }

  async function save(e) {
    e.preventDefault()
    const body = {
      ...form,
      client: Number(form.client),
      total_amount: form.total_amount || 0,
      delivery_date: form.delivery_date || null,
      last_server_payment_at: form.last_server_payment_at || null,
      last_server_payment_amount: form.last_server_payment_amount === '' ? null : form.last_server_payment_amount,
      server_payment_due_date: form.server_payment_due_date || null,
    }
    try {
      if (editing) await api(`/projects/${editing.id}/`, { method: 'PUT', body })
      else await api('/projects/', { method: 'POST', body })
      setOpen(false)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(id) {
    if (!confirm('حذف المشروع؟')) return
    await api(`/projects/${id}/`, { method: 'DELETE' })
    await load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>المشاريع</h1>
          <p>التفاصيل، تاريخ التسليم، المتبقي من الحساب، واشتراك السيرفر</p>
        </div>
        <button className="btn" type="button" onClick={openCreate}>مشروع جديد</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>المشروع</th>
              <th>العميل</th>
              <th>المبلغ</th>
              <th>المتبقي</th>
              <th>التسليم</th>
              <th>الحالة</th>
              <th>آخر دفعة سيرفر</th>
              <th>الدفع القادم للتجديد</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td>{p.client_name}</td>
                <td>{money(p.total_amount)}</td>
                <td>{money(p.remaining_amount)}</td>
                <td>{p.delivery_date || '—'}</td>
                <td><StatusBadge status={p.status} /></td>
                <td className="nowrap-cell">{lastPaymentText(p)}</td>
                <td><DueBadge date={p.server_payment_due_date} /></td>
                <td>
                  <div className="actions nowrap">
                    <button className="btn secondary" type="button" onClick={() => setServerProjectId(p.id)}>السيرفر</button>
                    <button className="btn secondary" type="button" onClick={() => openEdit(p)}>تعديل</button>
                    <button className="btn danger" type="button" onClick={() => remove(p.id)}>حذف</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <div className="empty">لا توجد مشاريع</div>}
      </div>

      {open && (
        <Modal title={editing ? 'تعديل مشروع' : 'مشروع جديد'} onClose={() => setOpen(false)}>
          <form onSubmit={save}>
            <div className="form-grid">
              <label>
                العميل
                <select value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} required>
                  <option value="">اختر</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>
                الحالة
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="in_progress">جارٍ</option>
                  <option value="delivered">مسلّم</option>
                  <option value="on_hold">متوقف</option>
                </select>
              </label>
              <label className="full">
                العنوان
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </label>
              <label>
                المبلغ الكلي
                <input type="number" step="0.01" value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: e.target.value })} />
              </label>
              <label>
                تاريخ التسليم
                <input type="date" value={form.delivery_date} onChange={(e) => setForm({ ...form, delivery_date: e.target.value })} />
              </label>
              <label className="full">
                التفاصيل
                <textarea value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
              </label>

              <div className="form-section">السيرفر والاشتراك</div>
              <label>
                آخر مرة العميل دفع
                <input
                  type="date"
                  value={form.last_server_payment_at}
                  onChange={(e) => updateServer({ last_server_payment_at: e.target.value })}
                  required={form.last_server_payment_amount !== ''}
                />
              </label>
              <label>
                دفع كام
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.last_server_payment_amount}
                  onChange={(e) => setForm({ ...form, last_server_payment_amount: e.target.value })}
                  required={Boolean(form.last_server_payment_at)}
                />
              </label>
              <label>
                اشترك قد إيه
                <select
                  value={form.server_billing_cycle}
                  onChange={(e) => updateServer({ server_billing_cycle: e.target.value })}
                >
                  {Object.entries(CYCLE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label>
                مزود السيرفر (اختياري)
                <input value={form.server_provider} onChange={(e) => setForm({ ...form, server_provider: e.target.value })} placeholder="مثال: Hostinger" />
              </label>
              <label className="full">
                ميعاد الدفع القادم لتجديد السيرفر
                <input
                  type="date"
                  value={form.server_payment_due_date}
                  onChange={(e) => {
                    setNextTouched(true)
                    setForm({ ...form, server_payment_due_date: e.target.value })
                  }}
                />
                <small className="hint">بيتحسب تلقائياً من تاريخ آخر دفعة + مدة الاشتراك، وتقدر تعدّله.</small>
              </label>
              {!editing?.last_server_payment_at && form.last_server_payment_at && (
                <label className="check full">
                  <input
                    type="checkbox"
                    checked={form.add_last_payment_to_vault}
                    onChange={(e) => setForm({ ...form, add_last_payment_to_vault: e.target.checked })}
                  />
                  أضف مبلغ آخر دفعة للخزنة (لو الفلوس دي لسه ماتسجلتش في الخزنة)
                </label>
              )}
            </div>
            <div className="modal-actions">
              <button className="btn secondary" type="button" onClick={() => setOpen(false)}>إلغاء</button>
              <button className="btn" type="submit">حفظ</button>
            </div>
          </form>
        </Modal>
      )}

      {serverProjectId && (
        <ServerRenewalModal
          projectId={serverProjectId}
          onClose={() => setServerProjectId(null)}
          onChanged={() => load().catch((e) => setError(e.message))}
        />
      )}
    </div>
  )
}
