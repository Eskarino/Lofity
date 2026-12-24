import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const chemin = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  base: './',
  resolve: { alias: { '@': chemin('./src') } },
  build: {
    target: 'es2022',
    rollupOptions: { input: { lecteur: chemin('./index.html'), catalogue: chemin('./catalogue.html') } },
  },
})
