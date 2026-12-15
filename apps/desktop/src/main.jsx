import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/app.css'
import './styles/glass.css'

import { setupNativeWindow } from './native'

// In de Windows-app (Tauri) is het venster doorschijnend: bureaublad schemert door
setupNativeWindow()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
