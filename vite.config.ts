import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Same shape as ffu-web: BrowserRouter at a domain root, so base '/' + public/404.html as the
// GitHub Pages SPA fallback once this is hosted. Port 5174 so it can run beside ffu-web's 5173.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/',
  server: { port: 5174, strictPort: true },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: true,
  },
})
