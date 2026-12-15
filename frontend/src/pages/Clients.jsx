import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, unwrapList } from '../api'
import Modal from '../components/Modal'
import { money } from '../dates'

const empty = { name: '', phone: '', email: '', notes: '' }

export default function Clients() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    setItems(unwrapList(await api('/clients/')))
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
      name: item.name,
      phone: item.phone || '',
      email: item.email || '',
      notes: item.notes || '',
    })
    setOpen(true)
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    try {
      if (editing) {
        await api(`/clients/${editing.id}/`, { method: 'PUT', body: form })
      } else {
        await api('/clients/', { method: 'POST', body: form })
      }
      setOpen(false)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove(id) {
    if (!confirm('حذف العميل؟')) return
    await api(`/clients/${id}/`, { method: 'DELETE' })
    await load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>العملاء</h1>
          <p>بيانات العملاء، كشف الحساب، والمستحق اللي لسه محتاج تحصّله</p>
        </div>
        <button className="btn" type="button" onClick={openCreate}>عميل جديد</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>الاسم</th>
              <th>الهاتف</th>
              <th>مشاريع</th>
              <th>مستحق منّه</th>
              <th>محصّل</th>
              <th>متأخر</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {[...items]
              .sort((a, b) => Number(b.amount_due || 0) - Number(a.amount_due || 0))
              .map((c) => (
              <tr key={c.id}>
                <td><Link to={`/clients/${c.id}`}>{c.name}</Link></td>
                <td>{c.phone || '—'}</td>
                <td>{c.projects_count}</td>
                <td>
                  <strong className={Number(c.amount_due) > 0 ? 'due-strong' : ''}>
                    {money(c.amount_due)}
                  </strong>
                </td>
                <td>{money(c.total_collected)}</td>
                <td>{Number(c.overdue_installments) > 0 ? (
                  <span className="badge danger">{money(c.overdue_installments)}</span>
                ) : '—'}</td>
                <td>
                  <div className="actions nowrap">
                    <Link className="btn secondary" to={`/clients/${c.id}`}>كشف حساب</Link>
                    <button className="btn secondary" type="button" onClick={() => openEdit(c)}>تعديل</button>
                    <button className="btn danger" type="button" onClick={() => remove(c.id)}>حذف</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <div className="empty">لا يوجد عملاء بعد</div>}
      </div>

      {open && (
        <Modal title={editing ? 'تعديل عميل' : 'عميل جديد'} onClose={() => setOpen(false)}>
          <form onSubmit={save}>
            <div className="form-grid">
              <label>
                الاسم
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </label>
              <label>
                الهاتف
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </label>
              <label className="full">
                الإيميل
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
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
