import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { execSync } from 'node:child_process'

// The commit a build was made from, shown in the dashboard's footer so the sites that serve it can be compared.
const build = (() => { try { return (process.env.GITHUB_SHA || execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString()).trim().slice(0, 7) || 'dev' } catch { return 'dev' } })()

export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
  define: { __BUILD__: JSON.stringify(build) },
  build: {
    sourcemap: false,
    target: 'es2020',
    cssMinify: true,
    assetsInlineLimit: 4096,
    rollupOptions: {
      input: { home: 'index.html', rentals: 'gpu-rental/index.html', fleet: 'gpu-rental/dashboard/index.html' },
      output: {
        manualChunks: {
          motion: ['gsap', 'gsap/ScrollTrigger'],
        },
      },
    },
  },
})
