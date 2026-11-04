import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../AuthContext'
import {
  BellIcon,
  CardIcon,
  CloseIcon,
  DashboardIcon,
  LogoutIcon,
  MenuIcon,
  ProjectIcon,
  ServerIcon,
  SettingsIcon,
  UsersIcon,
  VaultIcon,
  WrenchIcon,
} from './Icons'

const sections = [
  {
    title: 'الرئيسية',
    links: [
      { to: '/', label: 'لوحة التحكم', icon: DashboardIcon, end: true },
      { to: '/notifications', label: 'التنبيهات', icon: BellIcon, badge: 'unread' },
    ],
  },
  {
    title: 'العملاء والمشاريع',
    links: [
      { to: '/clients', label: 'العملاء', icon: UsersIcon },
      { to: '/projects', label: 'المشاريع', icon: ProjectIcon },
      { to: '/servers', label: 'اشتراكات السيرفرات', icon: ServerIcon },
      { to: '/maintenance', label: 'الصيانة', icon: WrenchIcon },
    ],
  },
  {
    title: 'المالية',
    links: [
      { to: '/payments', label: 'المدفوعات', icon: CardIcon },
      { to: '/vault', label: 'الخزنة والمصاريف', icon: VaultIcon },
    ],
  },
  {
    title: 'النظام',
    links: [{ to: '/settings', label: 'الإعدادات', icon: SettingsIcon }],
  },
]

function Brand({ light = false }) {
  return (
    <div className="brand">
      <img
        className="brand-logo"
        src={light ? '/brand/logo-mark-light.png' : '/brand/logo-mark.png'}
        alt=""
      />
      <div>
        <div className="brand-name">AK TECH</div>
        <div className="brand-sub">نظام إدارة الشركة</div>
      </div>
    </div>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    setMenuOpen(false)
    api('/notifications/?is_read=false')
      .then((data) => setUnread(data?.count ?? 0))
      .catch(() => {})
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const username = user?.username || 'أدمن'

  return (
    <div className="app-shell">
      <header className="topbar">
        <Brand />
        <button
          className="icon-btn"
          type="button"
          aria-label="فتح القائمة"
          onClick={() => setMenuOpen(true)}
        >
          <MenuIcon />
        </button>
      </header>

      <div
        className={`sidebar-backdrop ${menuOpen ? 'show' : ''}`}
        onClick={() => setMenuOpen(false)}
      />

      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="sidebar-head">
          <Brand light />
          <button
            className="icon-btn sidebar-close"
            type="button"
            aria-label="إغلاق القائمة"
            onClick={() => setMenuOpen(false)}
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="nav">
          {sections.map((section) => (
            <div className="nav-section" key={section.title}>
              <div className="nav-title">{section.title}</div>
              {section.links.map(({ to, label, icon: Icon, end, badge }) => (
                <NavLink key={to} to={to} end={end} className="nav-link">
                  <Icon />
                  <span>{label}</span>
                  {badge === 'unread' && unread > 0 && (
                    <span className="nav-badge">{unread > 99 ? '99+' : unread}</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="avatar">{username.charAt(0).toUpperCase()}</div>
          <div className="user-meta">
            <div className="user-name">{username}</div>
            <div className="user-role">مدير النظام</div>
          </div>
          <button className="icon-btn" type="button" onClick={logout} title="تسجيل الخروج" aria-label="تسجيل الخروج">
            <LogoutIcon />
          </button>
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
