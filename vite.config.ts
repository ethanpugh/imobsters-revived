import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['assets/icons/icon.png', 'assets/icons/icon_xxhdpi.png'],
      manifest: {
        name: 'iMobsters: Revived',
        short_name: 'iMobsters',
        description: 'Unofficial offline fan revival of iMobsters 1.6.3 with PvE AI rivals',
        theme_color: '#0b0b0d',
        background_color: '#0b0b0d',
        display: 'standalone',
        icons: [
          {
            src: '/assets/icons/icon.png',
            sizes: '160x160',
            type: 'image/png',
          },
          {
            src: '/assets/icons/icon_xxhdpi.png',
            sizes: '144x144',
            type: 'image/png',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg,mp3,mp4,webmanifest}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/engine/**/*.test.ts'],
  },
});
