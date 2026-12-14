import { defineConfig } from 'vite'
import { loadCatalog } from './scripts/catalog.mjs'

const catalogId = 'virtual:catalog'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: { output: { manualChunks: { katex: ['katex'] } } },
  },
  plugins: [{
    name: 'math2code-content',
    resolveId(id) {
      if (id === catalogId) return '\0' + id
    },
    load(id) {
      if (id === '\0' + catalogId) return `export default ${JSON.stringify(loadCatalog())}`
    },
    configureServer(server) {
      server.watcher.on('all', (_, file) => {
        if (!file.startsWith(server.config.root + '/content/')) return
        const catalog = server.moduleGraph.getModuleById('\0' + catalogId)
        if (catalog) server.moduleGraph.invalidateModule(catalog)
        server.ws.send({ type: 'full-reload' })
      })
    },
  }],
})

