import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Workouts from './pages/Workouts'
import WorkoutDetail from './pages/WorkoutDetail'
import WorkoutEditor from './pages/WorkoutEditor'
import Session from './pages/Session'
import Profile from './pages/Profile'
import Placeholder from './pages/Placeholder'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Home />} />
            <Route path="/workouts" element={<Workouts />} />
            <Route path="/workouts/new" element={<WorkoutEditor />} />
            <Route path="/workouts/:id" element={<WorkoutDetail />} />
            <Route path="/workouts/:id/edit" element={<WorkoutEditor />} />
            <Route path="/friends" element={<Placeholder title="Vrienden" text="Hier zoek en voeg je straks vrienden toe." />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          {/* Tijdens een workout geen navigatiebalk: meer ruimte voor de sets */}
          <Route element={<ProtectedRoute nav={false} />}>
            <Route path="/session/:id" element={<Session />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
