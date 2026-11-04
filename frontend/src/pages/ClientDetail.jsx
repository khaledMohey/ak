import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, unwrapList } from '../api'
import DueBadge from '../components/DueBadge'
import { CYCLE_LABELS } from '../dates'
import StatusBadge from '../components/StatusBadge'

export default function ClientDetail() {
  const { id } = useParams()
  const [client, setClient] = useState(null)
  const [projects, setProjects] = useState([])
  const [maintenance, setMaintenance] = useState([])
  const [payments, setPayments] = useState([])
  const [contacts, setContacts] = useState([])
  const [renewals, setRenewals] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api(`/clients/${id}/`),
      api(`/projects/?client=${id}`),
      api(`/maintenance/?client=${id}`),
      api(`/payments/?client=${id}`),
      api(`/whatsapp/contacts/?client=${id}`),
      api(`/server-renewals/?project__client=${id}`),
    ])
      .then(([c, p, m, pay, wa, sr]) => {
        setClient(c)
        setProjects(unwrapList(p))
        setMaintenance(unwrapList(m))
        setPayments(unwrapList(pay))
        setContacts(unwrapList(wa))
        setRenewals(unwrapList(sr))
      })
      .catch((e) => setError(e.message))
  }, [id])

  if (error) return <div className="error">{error}</div>
  if (!client) return <div className="empty">جاري التحميل...</div>

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{client.name}</h1>
          <p>{client.phone || 'بدون هاتف'} {client.email ? `— ${client.email}` : ''}</p>
        </div>
        <Link className="btn secondary" to="/clients">رجوع</Link>
      </div>

      {client.notes && <div className="panel" style={{ marginBottom: '1rem' }}>{client.notes}</div>}

      <div className="grid grid-2">
        <div className="panel">
          <h2>المشاريع</h2>
          {projects.map((p) => (
            <div className="notif-item" key={p.id}>
              <strong>{p.title}</strong>
              <span>
                المتبقي: {Number(p.remaining_amount).toLocaleString('ar-EG')} — <StatusBadge status={p.status} />
              </span>
              {p.server_payment_due_date && (
                <span className="due-line">
                  الدفع القادم لتجديد السيرفر: <DueBadge date={p.server_payment_due_date} />
                </span>
              )}
            </div>
          ))}
          {!projects.length && <div className="empty">لا مشاريع</div>}
        </div>
        <div className="panel">
          <h2>عقود الصيانة</h2>
          {maintenance.map((m) => (
            <div className="notif-item" key={m.id}>
              <strong>{m.title || 'عقد صيانة'}</strong>
              <span>
                {m.start_date} ← {m.end_date} — <StatusBadge status={m.status} />
              </span>
            </div>
          ))}
          {!maintenance.length && <div className="empty">لا عقود</div>}
        </div>
        <div className="panel">
          <h2>الدفعات</h2>
          {payments.map((p) => (
            <div className="notif-item" key={p.id}>
              <strong>{p.title || `دفعة ${p.amount}`}</strong>
              <span>
                استحقاق {p.due_date} — <StatusBadge status={p.status} />
              </span>
            </div>
          ))}
          {!payments.length && <div className="empty">لا دفعات</div>}
        </div>
        <div className="panel">
          <h2>أرقام واتساب</h2>
          {contacts.map((c) => (
            <div className="notif-item" key={c.id}>
              <strong>{c.profile_name || c.phone}</strong>
              <span>{c.phone} — {c.last_message_preview || 'بدون رسائل'}</span>
            </div>
          ))}
          {!contacts.length && <div className="empty">لا جهات واتساب مرتبطة</div>}
        </div>
        <div className="panel table-wrap" style={{ gridColumn: '1 / -1' }}>
          <h2>سجل اشتراكات السيرفر</h2>
          <table>
            <thead>
              <tr>
                <th>دفع إمتى</th>
                <th>المشروع</th>
                <th>دفع كام</th>
                <th>المدة</th>
                <th>الدفع القادم</th>
                <th>ملاحظات</th>
              </tr>
            </thead>
            <tbody>
              {renewals.map((r) => (
                <tr key={r.id}>
                  <td>{r.paid_at}</td>
                  <td>{r.project_title}</td>
                  <td>{Number(r.amount).toLocaleString('ar-EG')}</td>
                  <td>{CYCLE_LABELS[r.duration]}</td>
                  <td>{r.next_payment_date || '—'}</td>
                  <td>{r.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!renewals.length && <div className="empty">لا توجد حركات اشتراك سيرفر</div>}
        </div>
      </div>
    </div>
  )
}
