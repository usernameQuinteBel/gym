import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { AuthProvider, useAuth } from '@gym/shared/auth'
import { applyAccent } from '@gym/shared/accent'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Workouts from './pages/Workouts'
import WorkoutDetail from './pages/WorkoutDetail'
import WorkoutEditor from './pages/WorkoutEditor'
import Session from './pages/Session'
import Exercises from './pages/Exercises'
import ExerciseDetail from './pages/ExerciseDetail'
import ExerciseEditor from './pages/ExerciseEditor'
import Profile from './pages/Profile'
import Placeholder from './pages/Placeholder'

export default function App() {
  return (
    <AuthProvider>
      <AccentSync />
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
            <Route path="/exercises" element={<Exercises />} />
            <Route path="/exercises/new" element={<ExerciseEditor />} />
            <Route path="/exercises/:id" element={<ExerciseDetail />} />
            <Route path="/exercises/:id/edit" element={<ExerciseEditor />} />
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

// Accentkleur uit je profiel toepassen (dezelfde als in de pc-app)
function AccentSync() {
  const { profile } = useAuth()
  useEffect(() => { if (profile?.accent_color) applyAccent(profile.accent_color) }, [profile?.accent_color])
  return null
}
