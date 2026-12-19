import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/exam-practice-app/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['app-icon.svg'],
      manifest: {
        name: 'גאונוני - תרגול למבחני מחוננים',
        short_name: 'גאונוני',
        description: 'אימונים ומבחני סימולציה בעברית',
        lang: 'he',
        dir: 'rtl',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f4f1e9',
        theme_color: '#176b52',
        orientation: 'any',
        icons: [
          { src: './app-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: './app-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
      },
    }),
  ],
})
