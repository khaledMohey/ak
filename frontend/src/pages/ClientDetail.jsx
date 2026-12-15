import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, unwrapList } from '../api'
import DueBadge from '../components/DueBadge'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'
import { CYCLE_LABELS, money, todayISO } from '../dates'

const emptyCollect = {
  amount: '',
  paid_at: todayISO(),
  project: '',
  maintenance_contract: '',
  title: 'تحصيل من العميل',
  notes: '',
}

export default function ClientDetail() {
  const { id } = useParams()
  const [client, setClient] = useState(null)
  const [statement, setStatement] = useState(null)
  const [contacts, setContacts] = useState([])
  const [renewals, setRenewals] = useState([])
  const [collectOpen, setCollectOpen] = useState(false)
  const [collectForm, setCollectForm] = useState(emptyCollect)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    const [c, st, wa, sr] = await Promise.all([
      api(`/clients/${id}/`),
      api(`/clients/${id}/statement/`),
      api(`/whatsapp/contacts/?client=${id}`),
      api(`/server-renewals/?project__client=${id}`),
    ])
    setClient(c)
    setStatement(st)
    setContacts(unwrapList(wa))
    setRenewals(unwrapList(sr))
  }

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [id])

  function openCollect(prefill = {}) {
    setCollectForm({
      ...emptyCollect,
      paid_at: todayISO(),
      ...prefill,
    })
    setCollectOpen(true)
  }

  async function saveCollect(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const body = {
        amount: collectForm.amount,
        paid_at: collectForm.paid_at || null,
        project: collectForm.project ? Number(collectForm.project) : null,
        maintenance_contract: collectForm.maintenance_contract
          ? Number(collectForm.maintenance_contract)
          : null,
        title: collectForm.title,
        notes: collectForm.notes,
      }
      const res = await api(`/clients/${id}/collect/`, { method: 'POST', body })
      setStatement(res.statement)
      setCollectOpen(false)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function markInstallmentPaid(paymentId) {
    try {
      await api(`/payments/${paymentId}/mark_paid/`, { method: 'POST', body: {} })
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  if (!client && !error) return <div className="empty">جاري التحميل...</div>
  if (!client) return <div className="error">{error}</div>

  const summary = statement?.summary || {}
  const projects = statement?.projects || []
  const openInstallments = statement?.open_installments || []
  const ledger = statement?.ledger || []

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{client.name}</h1>
          <p>
            {client.phone || 'بدون هاتف'}
            {client.email ? ` — ${client.email}` : ''}
          </p>
        </div>
        <div className="actions">
          <button className="btn" type="button" onClick={() => openCollect()}>
            تحصيل فلوس
          </button>
          <Link className="btn secondary" to="/clients">رجوع</Link>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {client.notes && <div className="panel" style={{ marginBottom: '1rem' }}>{client.notes}</div>}

      <div className="grid grid-4" style={{ marginBottom: '1rem' }}>
        <div className="stat">
          <div className="label">مستحق من العميل</div>
          <div className="value">{money(summary.amount_due)}</div>
        </div>
        <div className="stat">
          <div className="label">إجمالي المحصّل</div>
          <div className="value">{money(summary.total_collected)}</div>
        </div>
        <div className="stat">
          <div className="label">متبقي المشاريع</div>
          <div className="value">{money(summary.projects_remaining)}</div>
        </div>
        <div className="stat">
          <div className="label">دفعات متأخرة</div>
          <div className="value">{money(summary.overdue_installments)}</div>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: '1rem' }}>
        <div className="panel">
          <h2>ملخص الحساب</h2>
          <div className="summary-list">
            <div><span>قيمة المشاريع</span><strong>{money(summary.projects_total)}</strong></div>
            <div><span>مدفوع من المشاريع</span><strong>{money(summary.projects_paid)}</strong></div>
            <div><span>متبقي المشاريع</span><strong>{money(summary.projects_remaining)}</strong></div>
            <div><span>متبقي الصيانة</span><strong>{money(summary.maintenance_remaining)}</strong></div>
            <div><span>دفعات مجدولة غير مدفوعة</span><strong>{money(summary.unpaid_installments)}</strong></div>
            <div><span>محصّل اشتراكات سيرفر</span><strong>{money(summary.server_collected)}</strong></div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-toolbar">
            <h2>مستحقات مفتوحة</h2>
            <button className="btn secondary" type="button" onClick={() => openCollect()}>تحصيل جديد</button>
          </div>
          {openInstallments.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>الوصف</th>
                    <th>المرتبط</th>
                    <th>المبلغ</th>
                    <th>الاستحقاق</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {openInstallments.map((p) => (
                    <tr key={p.id}>
                      <td>{p.title}</td>
                      <td>{p.project_title || '—'}</td>
                      <td>{money(p.amount)}</td>
                      <td><DueBadge date={p.due_date} /></td>
                      <td>
                        <button className="btn secondary" type="button" onClick={() => markInstallmentPaid(p.id)}>
                          تم التحصيل
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">مفيش دفعات مجدولة مفتوحة. تقدر تحصّل مباشرة بزرار «تحصيل فلوس».</div>
          )}
          {projects.filter((p) => Number(p.remaining_amount) > 0).length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h3 className="section-title">متبقي على المشاريع</h3>
              {projects.filter((p) => Number(p.remaining_amount) > 0).map((p) => (
                <div className="notif-item" key={p.id}>
                  <strong>{p.title}</strong>
                  <span>
                    متبقي {money(p.remaining_amount)} من أصل {money(p.total_amount)} — <StatusBadge status={p.status} />
                  </span>
                  <div className="actions" style={{ marginTop: '0.4rem' }}>
                    <button
                      className="btn secondary"
                      type="button"
                      onClick={() => openCollect({
                        project: String(p.id),
                        amount: p.remaining_amount,
                        title: `تحصيل — ${p.title}`,
                      })}
                    >
                      حصّل المتبقي
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="panel table-wrap" style={{ marginBottom: '1rem' }}>
        <h2>كشف الحساب</h2>
        <table>
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>البيان</th>
              <th>المرتبط</th>
              <th>عليه (مستحق)</th>
              <th>له (محصّل)</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            {ledger.map((e, idx) => (
              <tr key={`${e.ref_type}-${e.ref_id}-${idx}`}>
                <td>{e.date || '—'}</td>
                <td>{e.title}</td>
                <td>{e.related || '—'}</td>
                <td>{e.direction === 'debit' ? money(e.amount) : '—'}</td>
                <td>{e.direction === 'credit' ? money(e.amount) : '—'}</td>
                <td>
                  {e.status === 'paid' ? (
                    <span className="badge ok">مدفوع</span>
                  ) : e.status === 'overdue' ? (
                    <span className="badge danger">متأخر</span>
                  ) : (
                    <span className="badge warn">معلق</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!ledger.length && <div className="empty">لسه مفيش حركات على كشف الحساب</div>}
      </div>

      <div className="grid grid-2">
        <div className="panel table-wrap">
          <h2>سجل اشتراكات السيرفر</h2>
          <table>
            <thead>
              <tr>
                <th>دفع إمتى</th>
                <th>المشروع</th>
                <th>دفع كام</th>
                <th>المدة</th>
                <th>الدفع القادم</th>
              </tr>
            </thead>
            <tbody>
              {renewals.map((r) => (
                <tr key={r.id}>
                  <td>{r.paid_at}</td>
                  <td>{r.project_title}</td>
                  <td>{money(r.amount)}</td>
                  <td>{CYCLE_LABELS[r.duration]}</td>
                  <td>{r.next_payment_date || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!renewals.length && <div className="empty">لا توجد حركات اشتراك سيرفر</div>}
        </div>
        <div className="panel">
          <h2>واتساب</h2>
          {contacts.map((c) => (
            <div className="notif-item" key={c.id}>
              <strong>{c.profile_name || c.phone}</strong>
              <span>{c.phone} — {c.last_message_preview || 'بدون رسائل'}</span>
            </div>
          ))}
          {!contacts.length && <div className="empty">لا جهات واتساب مرتبطة</div>}
        </div>
      </div>

      {collectOpen && (
        <Modal title={`تحصيل فلوس — ${client.name}`} onClose={() => setCollectOpen(false)}>
          <form onSubmit={saveCollect}>
            <div className="form-grid">
              <label>
                المبلغ
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={collectForm.amount}
                  onChange={(e) => setCollectForm({ ...collectForm, amount: e.target.value })}
                  required
                />
              </label>
              <label>
                تاريخ التحصيل
                <input
                  type="date"
                  value={collectForm.paid_at}
                  onChange={(e) => setCollectForm({ ...collectForm, paid_at: e.target.value })}
                  required
                />
              </label>
              <label className="full">
                المشروع
                <select
                  value={collectForm.project}
                  onChange={(e) => setCollectForm({
                    ...collectForm,
                    project: e.target.value,
                    maintenance_contract: e.target.value ? '' : collectForm.maintenance_contract,
                  })}
                >
                  <option value="">اختر مشروع</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} — متبقي {money(p.remaining_amount)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full">
                الوصف
                <input
                  value={collectForm.title}
                  onChange={(e) => setCollectForm({ ...collectForm, title: e.target.value })}
                />
              </label>
              <label className="full">
                ملاحظات
                <textarea
                  value={collectForm.notes}
                  onChange={(e) => setCollectForm({ ...collectForm, notes: e.target.value })}
                  placeholder="تحويل بنكي، كاش، فودافون كاش..."
                />
              </label>
            </div>
            <p className="hint">المبلغ هيتسجل كدفعة مدفوعة ويدخل الخزنة، وهيقلل المتبقي على المشروع.</p>
            <div className="modal-actions">
              <button className="btn secondary" type="button" onClick={() => setCollectOpen(false)}>إلغاء</button>
              <button className="btn" type="submit" disabled={saving}>
                {saving ? 'جاري التسجيل...' : 'تأكيد التحصيل'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
