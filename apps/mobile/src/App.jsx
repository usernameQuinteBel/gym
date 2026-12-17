import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from '@gym/shared/auth'
import { useLang } from '@gym/shared/i18n'
import Layout from './components/Layout'
import Home from './pages/Home'
import AppInfo from './pages/AppInfo'
import Hevy from './pages/Hevy'
import Login from './pages/Login'
import Register from './pages/Register'
import Account from './pages/Account'
import NotFound from './pages/NotFound'

function OnlyLoggedIn({ children }) {
  const { session, loading } = useAuth()
  if (loading) return null
  return session ? children : <Navigate to="/inloggen" replace />
}

export default function App() {
  const lang = useLang()
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes key={lang}>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/app" element={<AppInfo />} />
            <Route path="/hevy" element={<Hevy />} />
            <Route path="/inloggen" element={<Login />} />
            <Route path="/registreren" element={<Register />} />
            <Route path="/account" element={<OnlyLoggedIn><Account /></OnlyLoggedIn>} />
            {/* oude adressen van de logsite */}
            <Route path="/login" element={<Navigate to="/inloggen" replace />} />
            <Route path="/register" element={<Navigate to="/registreren" replace />} />
            <Route path="/profile" element={<Navigate to="/account" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
