import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({command}) => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'icon.svg'],
        manifest: {
          id: '/',
          name: 'KI CLASH ARENA - Anime 2D Live Edition',
          short_name: 'KI CLASH',
          description: 'Arena pertarungan anime 2D interaktif berbasis chat untuk TikTok LIVE Studio di Windows 11.',
          theme_color: '#090e14',
          background_color: '#090e14',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          categories: ['games', 'entertainment'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
          navigateFallbackDenylist: [/^\/api\//, /^\/ws(\/|$)/],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      {
        name: 'sprite-manifest-urls',
        resolveId(id: string) {
          if (id === 'virtual:sprite-urls') {
            return '\0virtual:sprite-urls';
          }
          return null;
        },
        load(id: string) {
          if (id !== '\0virtual:sprite-urls') return null;
          const spritesDir = path.resolve(__dirname, 'src/assets/sprites');
          const files = fs.existsSync(spritesDir)
            ? fs.readdirSync(spritesDir).filter((f) => f.endsWith('.webp')).sort()
            : [];
          if (command === 'build') {
            const imports = files
              .map((file, idx) => `import s${idx} from '/src/assets/sprites/${file}';`)
              .join('\n');
            const entries = files
              .map((file, idx) => `  ${JSON.stringify(file)}: s${idx},`)
              .join('\n');
            return `${imports}\nexport default {\n${entries}\n};`;
          }
          const devEntries = files
            .map((file) => `  ${JSON.stringify(file)}: ${JSON.stringify(`/src/assets/sprites/${file}`)},`)
            .join('\n');
          return `export default {\n${devEntries}\n};`;
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Allow AI Studio preview proxy hosts (*.run.app) and local/LAN TikTok Live Studio hosts.
      allowedHosts: true as const,
      warmup: {
        clientFiles: ['./src/App.tsx', './src/game/engine.ts', './src/game/renderer.ts'],
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
