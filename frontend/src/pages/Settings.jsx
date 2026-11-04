import { useEffect, useState } from 'react'
import { api } from '../api'

export default function Settings() {
  const [form, setForm] = useState({
    company_name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
  })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api('/settings/company/')
      .then((data) =>
        setForm({
          company_name: data.company_name || '',
          phone: data.phone || '',
          email: data.email || '',
          address: data.address || '',
          notes: data.notes || '',
        }),
      )
      .catch((e) => setError(e.message))
  }, [])

  async function save(e) {
    e.preventDefault()
    setMessage('')
    setError('')
    try {
      await api('/settings/company/', { method: 'PUT', body: form })
      setMessage('تم حفظ إعدادات الشركة')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>الإعدادات</h1>
          <p>بيانات الشركة. إعدادات الإيميل وواتساب من ملف .env</p>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {message && <div className="badge ok" style={{ marginBottom: '1rem' }}>{message}</div>}
      <form className="panel" onSubmit={save}>
        <div className="form-grid">
          <label>
            اسم الشركة
            <input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} />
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
            العنوان
            <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </label>
          <label className="full">
            ملاحظات
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>
        </div>
        <div className="modal-actions">
          <button className="btn" type="submit">حفظ</button>
        </div>
      </form>
    </div>
  )
}
