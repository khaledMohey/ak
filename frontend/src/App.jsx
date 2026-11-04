import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './AuthContext'
import Layout from './components/Layout'
import ClientDetail from './pages/ClientDetail'
import Clients from './pages/Clients'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Maintenance from './pages/Maintenance'
import NotificationsPage from './pages/Notifications'
import Payments from './pages/Payments'
import Projects from './pages/Projects'
import Servers from './pages/Servers'
import Settings from './pages/Settings'
import Vault from './pages/Vault'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="login-page">جاري التحميل...</div>
  if (!user) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/:id" element={<ClientDetail />} />
        <Route path="projects" element={<Projects />} />
        <Route path="servers" element={<Servers />} />
        <Route path="maintenance" element={<Maintenance />} />
        <Route path="payments" element={<Payments />} />
        <Route path="vault" element={<Vault />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
