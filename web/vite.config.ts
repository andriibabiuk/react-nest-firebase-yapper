import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite'
import { readFirebaseConfig } from './src/lib/firebase-config.ts'

const apiProxy: Record<string, ProxyOptions> = {
  '/api': {
    target: 'http://127.0.0.1:5001/yapper-162c0/europe-west1/api',
    changeOrigin: true,
  },
}

const requireFirebaseEnv: Plugin = {
  name: 'require-firebase-env',
  apply: 'build',
  config: (_, { mode }) => {
    readFirebaseConfig(loadEnv(mode, import.meta.dirname))
  },
}

export default defineConfig({
  plugins: [requireFirebaseEnv, react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: apiProxy,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
    proxy: apiProxy,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](?:react|react-dom|scheduler)[\\/]/, priority: 4 },
            { name: 'router', test: /node_modules[\\/]react-router[\\/]/, priority: 3 },
            { name: 'query', test: /node_modules[\\/]@tanstack[\\/]/, priority: 2 },
            {
              name: 'firebase',
              test: /node_modules[\\/](?:@firebase[\\/](?!storage[\\/])|firebase[\\/](?:app|auth)[\\/]|idb[\\/])/,
              priority: 1,
            },
          ],
        },
      },
    },
  },
})
