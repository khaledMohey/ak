import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, unwrapList } from '../api'
import { CYCLE_LABELS, daysUntil, lastPaymentText, money } from '../dates'
import DueBadge from '../components/DueBadge'
import ServerRenewalModal from '../components/ServerRenewalModal'

const hasServer = (p) => p.server_payment_due_date || p.last_server_payment_at

const dueDays = (p) => daysUntil(p.server_payment_due_date) ?? Infinity

export default function Servers() {
  const [projects, setProjects] = useState([])
  const [log, setLog] = useState([])
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')

  async function load() {
    const [p, r] = await Promise.all([api('/projects/'), api('/server-renewals/')])
    setProjects(unwrapList(p).filter(hasServer).sort((a, b) => dueDays(a) - dueDays(b)))
    setLog(unwrapList(r))
  }

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [])

  const dueSoon = projects.filter((p) => {
    const d = dueDays(p)
    return d >= 0 && d <= 7
  }).length
  const overdue = projects.filter((p) => dueDays(p) < 0).length
  const collected = log.reduce((sum, r) => sum + Number(r.amount), 0)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>اشتراكات السيرفرات</h1>
          <p>آخر مرة كل عميل دفع، مدة اشتراكه، وميعاد الدفع القادم لتجديد السيرفر</p>
        </div>
      </div>
      {error && <div className="error">{error}</div>}

      <div className="grid grid-4" style={{ marginBottom: '1rem' }}>
        <div className="stat">
          <div className="label">سيرفرات مسجلة</div>
          <div className="value">{projects.length}</div>
        </div>
        <div className="stat">
          <div className="label">تجديد خلال 7 أيام</div>
          <div className="value">{dueSoon}</div>
        </div>
        <div className="stat">
          <div className="label">تجديد متأخر</div>
          <div className="value">{overdue}</div>
        </div>
        <div className="stat">
          <div className="label">إجمالي المحصّل</div>
          <div className="value">{money(collected)}</div>
        </div>
      </div>

      <div className="panel table-wrap" style={{ marginBottom: '1rem' }}>
        <h2>السيرفرات</h2>
        <table>
          <thead>
            <tr>
              <th>المشروع</th>
              <th>العميل</th>
              <th>آخر مرة دفع</th>
              <th>مشترك قد إيه</th>
              <th>الدفع القادم للتجديد</th>
              <th>المزود</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td><Link to={`/clients/${p.client}`}>{p.client_name}</Link></td>
                <td className="nowrap-cell">{lastPaymentText(p)}</td>
                <td>{CYCLE_LABELS[p.server_billing_cycle]}</td>
                <td><DueBadge date={p.server_payment_due_date} /></td>
                <td>{p.server_provider || '—'}</td>
                <td>
                  <button className="btn secondary" type="button" onClick={() => setSelected(p.id)}>
                    تسجيل دفع / السجل
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!projects.length && (
          <div className="empty">
            لا توجد سيرفرات مسجلة. أضف بيانات السيرفر من صفحة <Link to="/projects">المشاريع</Link> عند تعديل المشروع.
          </div>
        )}
      </div>

      <div className="panel table-wrap">
        <h2>سجل كل الحركات</h2>
        <table>
          <thead>
            <tr>
              <th>دفع إمتى</th>
              <th>العميل</th>
              <th>المشروع</th>
              <th>دفع كام</th>
              <th>المدة</th>
              <th>الدفع القادم</th>
              <th>ملاحظات</th>
            </tr>
          </thead>
          <tbody>
            {log.map((r) => (
              <tr key={r.id}>
                <td>{r.paid_at}</td>
                <td>{r.client_name}</td>
                <td>{r.project_title}</td>
                <td>{money(r.amount)}</td>
                <td>{CYCLE_LABELS[r.duration]}</td>
                <td>{r.next_payment_date || '—'}</td>
                <td>{r.notes || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!log.length && <div className="empty">لا توجد حركات بعد</div>}
      </div>

      {selected && (
        <ServerRenewalModal
          projectId={selected}
          onClose={() => setSelected(null)}
          onChanged={() => load().catch((e) => setError(e.message))}
        />
      )}
    </div>
  )
}
