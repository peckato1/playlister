import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // relative asset URLs, resolved against <base href> which the server sets to the path the app is served at
  base: './',
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
})
