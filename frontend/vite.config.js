import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { '/api': 'http://localhost:8080' } },
  test: { environment: 'jsdom', setupFiles: './src/testSetup.js' },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules\/(?:react|react-dom|react-router|scheduler)\// },
            { name: 'motion-vendor', test: /node_modules\/framer-motion\// },
            { name: 'data-vendor', test: /node_modules\/@tanstack\// },
          ],
        },
      },
    },
  },
})
