import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    ViteImageOptimizer({
      jpg: { quality: 75 },
      png: { quality: 80 },
      webp: { quality: 80 },
    })
  ],
  test: {
    environment: 'jsdom',
    include: ['{src,tests/api}/**/*.test.{js,jsx}'],
    setupFiles: './src/test-setup.js',
  }
})
