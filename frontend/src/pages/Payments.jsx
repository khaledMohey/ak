import { useEffect, useState } from 'react'
import { api, unwrapList } from '../api'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'

const empty = {
  client: '',
  project: '',
  maintenance_contract: '',
  title: '',
  amount: '',
  due_date: '',
  notes: '',
}

export default function Payments() {
  const [items, setItems] = useState([])
  const [clients, setClients] = useState([])
  const [projects, setProjects] = useState([])
  const [maintenance, setMaintenance] = useState([])
  const [form, setForm] = useState(empty)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    const [list, clientList, projectList, maintList] = await Promise.all([
      api('/payments/'),
      api('/clients/'),
      api('/projects/'),
      api('/maintenance/'),
    ])
    setItems(unwrapList(list))
    setClients(unwrapList(clientList))
    setProjects(unwrapList(projectList))
    setMaintenance(unwrapList(maintList))
  }

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [])

  async function save(e) {
    e.preventDefault()
    const body = {
      client: Number(form.client),
      project: form.project ? Number(form.project) : null,
      maintenance_contract: form.maintenance_contract ? Number(form.maintenance_contract) : null,
      title: form.title,
      amount: form.amount,
      due_date: form.due_date,
      notes: form.notes,
    }
    try {
      await api('/payments/', { method: 'POST', body })
      setOpen(false)
      setForm(empty)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function markPaid(id) {
    await api(`/payments/${id}/mark_paid/`, { method: 'POST', body: {} })
    await load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>المدفوعات</h1>
          <p>متابعة مواعيد الدفع والمتبقي مع العملاء</p>
        </div>
        <button className="btn" type="button" onClick={() => setOpen(true)}>دفعة جديدة</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>الوصف</th>
              <th>العميل</th>
              <th>المرتبط</th>
              <th>المبلغ</th>
              <th>الاستحقاق</th>
              <th>الحالة</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.title || '—'}</td>
                <td>{p.client_name}</td>
                <td>{p.project_title || p.maintenance_title || '—'}</td>
                <td>{Number(p.amount).toLocaleString('ar-EG')}</td>
                <td>{p.due_date}</td>
                <td><StatusBadge status={p.status} /></td>
                <td>
                  {p.status !== 'paid' && (
                    <button className="btn secondary" type="button" onClick={() => markPaid(p.id)}>
                      تسجيل كمدفوع
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <div className="empty">لا توجد دفعات</div>}
      </div>

      {open && (
        <Modal title="دفعة جديدة" onClose={() => setOpen(false)}>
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
                المبلغ
                <input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
              </label>
              <label>
                مشروع
                <select value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value, maintenance_contract: '' })}>
                  <option value="">بدون</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </label>
              <label>
                عقد صيانة
                <select value={form.maintenance_contract} onChange={(e) => setForm({ ...form, maintenance_contract: e.target.value, project: '' })}>
                  <option value="">بدون</option>
                  {maintenance.map((m) => <option key={m.id} value={m.id}>{m.title || m.client_name}</option>)}
                </select>
              </label>
              <label>
                تاريخ الاستحقاق
                <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} required />
              </label>
              <label>
                الوصف
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label className="full">
                ملاحظات
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </label>
            </div>
            <div className="modal-actions">
              <button className="btn secondary" type="button" onClick={() => setOpen(false)}>إلغاء</button>
              <button className="btn" type="submit">حفظ</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
