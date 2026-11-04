import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/dashboard/')
      .then(setData)
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="error">{error}</div>
  if (!data) return <div className="empty">جاري التحميل...</div>

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>لوحة التحكم</h1>
          <p>ملخص سريع لحالة الشركة والتنبيهات العاجلة</p>
        </div>
        <button
          className="btn secondary"
          type="button"
          onClick={() => api('/alerts/run/', { method: 'POST' }).then(() => api('/dashboard/').then(setData))}
        >
          تشغيل فحص التنبيهات
        </button>
      </div>

      <div className="grid grid-4" style={{ marginBottom: '1rem' }}>
        <div className="stat">
          <div className="label">العملاء</div>
          <div className="value">{data.clients_count}</div>
        </div>
        <div className="stat">
          <div className="label">مشاريع جارية</div>
          <div className="value">{data.projects_in_progress}</div>
        </div>
        <div className="stat">
          <div className="label">دفعات متأخرة</div>
          <div className="value">{data.overdue_payments}</div>
        </div>
        <div className="stat">
          <div className="label">رصيد الخزنة</div>
          <div className="value">{Number(data.vault_balance).toLocaleString('ar-EG')}</div>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="panel">
          <h2>الصيانة</h2>
          <p>نشطة: {data.maintenance_active} — قاربت على الانتهاء: {data.maintenance_expiring}</p>
          <div className="actions" style={{ marginTop: '1rem' }}>
            <Link className="btn secondary" to="/maintenance">عرض العقود</Link>
            <Link className="btn secondary" to="/payments">المدفوعات</Link>
          </div>
        </div>
        <div className="panel">
          <h2>أحدث التنبيهات</h2>
          {data.recent_notifications?.length ? (
            data.recent_notifications.map((n) => (
              <div className="notif-item" key={n.id}>
                <strong>{n.title}</strong>
                <span>{n.message}</span>
              </div>
            ))
          ) : (
            <div className="empty">لا توجد تنبيهات حالياً</div>
          )}
          <Link className="btn secondary" to="/notifications">كل التنبيهات ({data.unread_notifications} غير مقروء)</Link>
        </div>
      </div>
    </div>
  )
}
