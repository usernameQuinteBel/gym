import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@gym/shared/auth'
import { useLang } from '@gym/shared/i18n'
import Layout from './components/Layout'
import TitleBar from './components/TitleBar'
import Login from './pages/Login'
import Home from './pages/Home'
import Muscles from './pages/Muscles'
import MuscleDetail from './pages/MuscleDetail'
import ExerciseDetail from './pages/ExerciseDetail'
import Growth from './pages/Growth'
import Workouts from './pages/Workouts'
import Schema from './pages/Schema'
import Photos from './pages/Photos'
import Coach from './pages/Coach'
import Settings from './pages/Settings'
import Friends from './pages/Friends'
import FriendDetail from './pages/FriendDetail'

export default function App() {
  // Taal wisselen: alles opnieuw opbouwen in de nieuwe taal
  const lang = useLang()
  return (
    <AuthProvider>
      <BrowserRouter>
        <TitleBar key={'t' + lang} />
        <Routes key={lang}>
          <Route path="/login" element={<Login />} />
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/spieren" element={<Muscles />} />
            <Route path="/spieren/:muscle" element={<MuscleDetail />} />
            <Route path="/oefeningen/:id" element={<ExerciseDetail />} />
            <Route path="/groei" element={<Growth />} />
            <Route path="/schema" element={<Schema />} />
            <Route path="/fotos" element={<Photos />} />
            <Route path="/coach" element={<Coach />} />
            <Route path="/workouts" element={<Workouts />} />
            <Route path="/vrienden" element={<Friends />} />
            <Route path="/vrienden/:id" element={<FriendDetail />} />
            <Route path="/instellingen" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
