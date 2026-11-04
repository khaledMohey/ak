import { useEffect, useState } from 'react'
import { api, unwrapList } from '../api'

export default function NotificationsPage() {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')

  async function load() {
    setItems(unwrapList(await api('/notifications/')))
  }

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [])

  async function markRead(id) {
    await api(`/notifications/${id}/mark_read/`, { method: 'POST', body: {} })
    await load()
  }

  async function markAll() {
    await api('/notifications/mark_all_read/', { method: 'POST', body: {} })
    await load()
  }

  async function runAlerts() {
    await api('/alerts/run/', { method: 'POST', body: {} })
    await load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>التنبيهات</h1>
          <p>صيانة تنتهي، دفعات مستحقة، ورسائل واتساب</p>
        </div>
        <div className="actions">
          <button className="btn secondary" type="button" onClick={runAlerts}>تشغيل الفحص</button>
          <button className="btn" type="button" onClick={markAll}>تعليم الكل كمقروء</button>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="panel">
        {items.map((n) => (
          <div className="notif-item" key={n.id} style={{ opacity: n.is_read ? 0.65 : 1 }}>
            <strong>{n.title}</strong>
            <span>{n.message}</span>
            <div className="actions" style={{ marginTop: '0.5rem' }}>
              {!n.is_read && (
                <button className="btn secondary" type="button" onClick={() => markRead(n.id)}>
                  تعليم كمقروء
                </button>
              )}
              {n.due_date && <span className="badge info">الاستحقاق: {n.due_date}</span>}
            </div>
          </div>
        ))}
        {!items.length && <div className="empty">لا توجد تنبيهات</div>}
      </div>
    </div>
  )
}
