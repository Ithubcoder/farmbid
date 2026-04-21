import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: 'localhost',
    proxy: {
      // REST API proxy
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false
      },
      // WebSocket proxy — routes /ws/* to backend port 8080
      '/ws': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
        ws: true   // ← enables WebSocket upgrade
      }
    }
  },
  optimizeDeps: {
    include: ['@stomp/stompjs']
    // sockjs-client removed (not used — using native WebSocket via brokerURL)
  }
})

