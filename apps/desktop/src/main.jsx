import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/app.css'
import './styles/glass.css'
import './styles/pages.css'
import './styles/motion.css'

import { setupNativeWindow } from './native'
import { initAccent } from '@gym/shared/accent'
import { addEnglish } from '@gym/shared/i18n'
import EN from './en'

addEnglish(EN)

// Windows-app: eigen titelbalk, venster eventueel doorschijnend
setupNativeWindow()
initAccent()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
