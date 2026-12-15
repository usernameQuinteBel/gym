import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  envDir: '../../',
  server: { port: 5174 },
  // Oefeningbeelden komen van de site
  define: { 'import.meta.env.VITE_MEDIA_BASE': JSON.stringify(process.env.VITE_MEDIA_BASE ?? 'https://gym.quintedev.be') },
})
