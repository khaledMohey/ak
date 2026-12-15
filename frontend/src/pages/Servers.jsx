import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, unwrapList } from '../api'
import { CYCLE_LABELS, daysUntil, lastPaymentText, money } from '../dates'
import DueBadge from '../components/DueBadge'
import Modal from '../components/Modal'
import ServerRenewalModal from '../components/ServerRenewalModal'

const hasSubscription = (p) => p.server_payment_due_date || p.last_server_payment_at || p.host_server
const dueDays = (p) => daysUntil(p.server_payment_due_date) ?? Infinity

const emptyServer = { name: '', provider: '', notes: '' }

export default function Servers() {
  const [servers, setServers] = useState([])
  const [projects, setProjects] = useState([])
  const [log, setLog] = useState([])
  const [selected, setSelected] = useState(null)
  const [filterServer, setFilterServer] = useState('')
  const [serverForm, setServerForm] = useState(emptyServer)
  const [editingServer, setEditingServer] = useState(null)
  const [serverOpen, setServerOpen] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    const [s, p, r] = await Promise.all([
      api('/servers/'),
      api('/projects/'),
      api('/server-renewals/'),
    ])
    setServers(unwrapList(s))
    setProjects(unwrapList(p).filter(hasSubscription).sort((a, b) => dueDays(a) - dueDays(b)))
    setLog(unwrapList(r))
  }

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [])

  const visibleProjects = filterServer
    ? projects.filter((p) => String(p.host_server) === String(filterServer))
    : projects

  const dueSoon = visibleProjects.filter((p) => {
    const d = dueDays(p)
    return d >= 0 && d <= 7
  }).length
  const overdue = visibleProjects.filter((p) => dueDays(p) < 0).length
  const collected = log
    .filter((r) => !filterServer || visibleProjects.some((p) => p.id === r.project))
    .reduce((sum, r) => sum + Number(r.amount), 0)

  function openCreateServer() {
    setEditingServer(null)
    setServerForm(emptyServer)
    setServerOpen(true)
  }

  function openEditServer(server) {
    setEditingServer(server)
    setServerForm({
      name: server.name || '',
      provider: server.provider || '',
      notes: server.notes || '',
    })
    setServerOpen(true)
  }

  async function saveServer(e) {
    e.preventDefault()
    setError('')
    try {
      if (editingServer) {
        await api(`/servers/${editingServer.id}/`, { method: 'PUT', body: serverForm })
      } else {
        await api('/servers/', { method: 'POST', body: serverForm })
      }
      setServerOpen(false)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeServer(id) {
    if (!confirm('حذف السيرفر؟ المشاريع هتفضل موجودة بس هتتشال من عليه.')) return
    await api(`/servers/${id}/`, { method: 'DELETE' })
    if (String(filterServer) === String(id)) setFilterServer('')
    await load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>اشتراكات السيرفرات</h1>
          <p>سجّل السيرفرات، اربط أكتر من مشروع على نفس السيرفر، وكل مشروع يفضل بمدة اشتراكه</p>
        </div>
        <button className="btn" type="button" onClick={openCreateServer}>سيرفر جديد</button>
      </div>
      {error && <div className="error">{error}</div>}

      <div className="panel table-wrap" style={{ marginBottom: '1rem' }}>
        <h2>السيرفرات (الجهاز / الاستضافة)</h2>
        <table>
          <thead>
            <tr>
              <th>اسم السيرفر</th>
              <th>المزود</th>
              <th>عدد المشاريع</th>
              <th>المشاريع</th>
              <th>ملاحظات</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {servers.map((s) => (
              <tr key={s.id}>
                <td>
                  <button className="linkish" type="button" onClick={() => setFilterServer(String(s.id))}>
                    {s.name}
                  </button>
                </td>
                <td>{s.provider || '—'}</td>
                <td>{s.projects_count}</td>
                <td>{s.project_titles?.length ? s.project_titles.join('، ') : '—'}</td>
                <td>{s.notes || '—'}</td>
                <td>
                  <div className="actions nowrap">
                    <button className="btn secondary" type="button" onClick={() => openEditServer(s)}>تعديل</button>
                    <button className="btn danger" type="button" onClick={() => removeServer(s.id)}>حذف</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!servers.length && (
          <div className="empty">
            مفيش سيرفرات بعد. اعمل «سيرفر جديد» وبعدين من صفحة المشاريع اختار السيرفر لكل مشروع.
          </div>
        )}
      </div>

      <div className="grid grid-4" style={{ marginBottom: '1rem' }}>
        <div className="stat">
          <div className="label">سيرفرات</div>
          <div className="value">{servers.length}</div>
        </div>
        <div className="stat">
          <div className="label">مشاريع ظاهرة</div>
          <div className="value">{visibleProjects.length}</div>
        </div>
        <div className="stat">
          <div className="label">تجديد خلال 7 أيام</div>
          <div className="value">{dueSoon}</div>
        </div>
        <div className="stat">
          <div className="label">تجديد متأخر</div>
          <div className="value">{overdue}</div>
        </div>
      </div>

      <div className="panel table-wrap" style={{ marginBottom: '1rem' }}>
        <div className="panel-toolbar">
          <h2>اشتراكات المشاريع</h2>
          <label className="inline-filter">
            تصفية بالسيرفر
            <select value={filterServer} onChange={(e) => setFilterServer(e.target.value)}>
              <option value="">الكل</option>
              {servers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>
        </div>
        <table>
          <thead>
            <tr>
              <th>المشروع</th>
              <th>العميل</th>
              <th>السيرفر</th>
              <th>آخر مرة دفع</th>
              <th>مشترك قد إيه</th>
              <th>الدفع القادم للتجديد</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visibleProjects.map((p) => (
              <tr key={p.id}>
                <td>{p.title}</td>
                <td><Link to={`/clients/${p.client}`}>{p.client_name}</Link></td>
                <td>{p.host_server_label || '—'}</td>
                <td className="nowrap-cell">{lastPaymentText(p)}</td>
                <td>{CYCLE_LABELS[p.server_billing_cycle]}</td>
                <td><DueBadge date={p.server_payment_due_date} /></td>
                <td>
                  <button className="btn secondary" type="button" onClick={() => setSelected(p.id)}>
                    تسجيل دفع / السجل
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visibleProjects.length && (
          <div className="empty">
            لا توجد اشتراكات ظاهرة. اربط المشروع بسيرفر من صفحة <Link to="/projects">المشاريع</Link>.
          </div>
        )}
        <div className="hint" style={{ marginTop: '0.75rem' }}>
          إجمالي المحصّل{filterServer ? ' (للتصفية الحالية)' : ''}: {money(collected)}
        </div>
      </div>

      <div className="panel table-wrap">
        <h2>سجل كل الحركات</h2>
        <table>
          <thead>
            <tr>
              <th>دفع إمتى</th>
              <th>العميل</th>
              <th>المشروع</th>
              <th>السيرفر</th>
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
                <td>{r.host_server_label || '—'}</td>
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

      {serverOpen && (
        <Modal title={editingServer ? 'تعديل سيرفر' : 'سيرفر جديد'} onClose={() => setServerOpen(false)}>
          <form onSubmit={saveServer}>
            <div className="form-grid">
              <label className="full">
                اسم السيرفر
                <input
                  value={serverForm.name}
                  onChange={(e) => setServerForm({ ...serverForm, name: e.target.value })}
                  placeholder="مثال: VPS-1 أو سيرفر العملاء الرئيسي"
                  required
                />
              </label>
              <label className="full">
                المزود
                <input
                  value={serverForm.provider}
                  onChange={(e) => setServerForm({ ...serverForm, provider: e.target.value })}
                  placeholder="مثال: Hostinger"
                />
              </label>
              <label className="full">
                ملاحظات
                <textarea
                  value={serverForm.notes}
                  onChange={(e) => setServerForm({ ...serverForm, notes: e.target.value })}
                />
              </label>
            </div>
            <div className="modal-actions">
              <button className="btn secondary" type="button" onClick={() => setServerOpen(false)}>إلغاء</button>
              <button className="btn" type="submit">حفظ</button>
            </div>
          </form>
        </Modal>
      )}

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
