import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/app.css'
import './styles/glass.css'

// In de Windows-app (Tauri) is het venster doorschijnend: bureaublad schemert door
if ('__TAURI_INTERNALS__' in window) document.documentElement.classList.add('native')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
