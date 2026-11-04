import { useEffect, useState } from 'react'
import { api, unwrapList } from '../api'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'

const empty = {
  client: '',
  project: '',
  title: '',
  start_date: '',
  end_date: '',
  amount: '',
  is_paid: false,
  notes: '',
}

export default function Maintenance() {
  const [items, setItems] = useState([])
  const [clients, setClients] = useState([])
  const [projects, setProjects] = useState([])
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    const [list, clientList, projectList] = await Promise.all([
      api('/maintenance/'),
      api('/clients/'),
      api('/projects/'),
    ])
    setItems(unwrapList(list))
    setClients(unwrapList(clientList))
    setProjects(unwrapList(projectList))
  }

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [])

  function openCreate() {
    setEditing(null)
    setForm(empty)
    setOpen(true)
  }

  function openEdit(item) {
    setEditing(item)
    setForm({
      client: item.client,
      project: item.project || '',
      title: item.title || '',
      start_date: item.start_date,
      end_date: item.end_date,
      amount: item.amount,
      is_paid: item.is_paid,
      notes: item.notes || '',
    })
    setOpen(true)
  }

  async function save(e) {
    e.preventDefault()
    const body = {
      ...form,
      client: Number(form.client),
      project: form.project ? Number(form.project) : null,
      amount: form.amount || 0,
    }
    try {
      if (editing) await api(`/maintenance/${editing.id}/`, { method: 'PUT', body })
      else await api('/maintenance/', { method: 'POST', body })
      setOpen(false)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(id) {
    if (!confirm('حذف عقد الصيانة؟')) return
    await api(`/maintenance/${id}/`, { method: 'DELETE' })
    await load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>عقود الصيانة</h1>
          <p>بداية الاشتراك ونهايته مع حالة التجديد والتنبيه</p>
        </div>
        <button className="btn" type="button" onClick={openCreate}>عقد جديد</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>العقد</th>
              <th>العميل</th>
              <th>من</th>
              <th>إلى</th>
              <th>المبلغ</th>
              <th>المتبقي</th>
              <th>الحالة</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id}>
                <td>{m.title || 'صيانة'}</td>
                <td>{m.client_name}</td>
                <td>{m.start_date}</td>
                <td>{m.end_date}</td>
                <td>{Number(m.amount).toLocaleString('ar-EG')}</td>
                <td>{Number(m.remaining_amount).toLocaleString('ar-EG')}</td>
                <td><StatusBadge status={m.status} /></td>
                <td>
                  <div className="actions">
                    <button className="btn secondary" type="button" onClick={() => openEdit(m)}>تعديل</button>
                    <button className="btn danger" type="button" onClick={() => remove(m.id)}>حذف</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <div className="empty">لا توجد عقود صيانة</div>}
      </div>

      {open && (
        <Modal title={editing ? 'تعديل عقد' : 'عقد صيانة جديد'} onClose={() => setOpen(false)}>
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
                المشروع (اختياري)
                <select value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}>
                  <option value="">بدون</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </label>
              <label className="full">
                العنوان
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label>
                البداية
                <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} required />
              </label>
              <label>
                النهاية
                <input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} required />
              </label>
              <label>
                المبلغ
                <input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </label>
              <label>
                مدفوع بالكامل؟
                <select
                  value={form.is_paid ? '1' : '0'}
                  onChange={(e) => setForm({ ...form, is_paid: e.target.value === '1' })}
                >
                  <option value="0">لا</option>
                  <option value="1">نعم</option>
                </select>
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
