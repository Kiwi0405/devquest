/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** The preview build (hash router, relative base) is hosted where service workers can't run. */
const previewBuild = process.env.VITE_HASH_ROUTER === '1'

/**
 * Files that only the desktop code editor (Monaco) needs: the editor chunk, every language/worker chunk it loads and its
 * CSS/font. They are kept out of the offline precache (~17 MB that phones never use) and cached on first use instead.
 */
const editorFiles = new Set<string>()
function findEditorFiles(): Plugin {
  return {
    name: 'devquest:find-editor-files',
    apply: 'build',
    generateBundle(_options, bundle) {
      editorFiles.clear()
      const chunks = Object.values(bundle).filter((f) => f.type === 'chunk')
      const byName = new Map(chunks.map((c) => [c.fileName, c]))
      const editor = chunks.find((c) => c.facadeModuleId?.includes('/features/editor/MonacoEditor'))
      if (!editor) return
      const walk = (start: string[], skip?: string): Set<string> => {
        const seen = new Set<string>()
        const todo = [...start]
        while (todo.length) {
          const name = todo.pop()!
          if (seen.has(name) || name === skip) continue
          seen.add(name)
          const c = byName.get(name)
          if (c) todo.push(...c.imports, ...c.dynamicImports)
        }
        return seen
      }
      // anything the rest of the app can reach stays in the precache
      const app = walk(chunks.filter((c) => c.isEntry).map((c) => c.fileName), editor.fileName)
      for (const name of walk([editor.fileName])) {
        if (app.has(name)) continue
        editorFiles.add(name)
        const meta = (byName.get(name) as { viteMetadata?: { importedCss: Set<string>; importedAssets: Set<string> } } | undefined)?.viteMetadata
        meta?.importedCss.forEach((f) => editorFiles.add(f))
        meta?.importedAssets.forEach((f) => editorFiles.add(f))
      }
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    findEditorFiles(),
    VitePWA({
      disable: previewBuild,
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'DevQuest — Enter the Code. Master the Quest.',
        short_name: 'DevQuest',
        description: 'An RPG for learning web development: clear coding missions, defeat bosses and level up, with an AI copilot.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#080a12',
        theme_color: '#080a12',
        categories: ['education', 'games'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Missions', url: '/missions', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Code Arena', url: '/arena', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
          { name: 'World Map', url: '/map', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        // the app shell, every page, lesson, quiz and exercise chunk, fonts and character art: all of it works offline
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        globIgnores: ['**/*.worker-*.js'],
        manifestTransforms: [async (entries) => ({ manifest: entries.filter((e) => !editorFiles.has(e.url)), warnings: [] })],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/__/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            // the desktop editor's files, once used (file names are content-hashed, so they never go stale)
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst',
            options: { cacheName: 'devquest-editor', expiration: { maxEntries: 300 } },
          },
        ],
        // Supabase (accounts, Copilot) is another origin and is never cached.
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    exclude: ['**/node_modules/**', 'tests/e2e/**', 'dist*/**'],
  },
})
