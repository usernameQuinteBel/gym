import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  envDir: '../../',          // .env staat in de root van de repo
  server: { port: 5173 },
})
