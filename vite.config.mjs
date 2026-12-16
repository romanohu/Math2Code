import { defineConfig } from 'vite'
import { loadCatalog } from './scripts/catalog.mjs'

const catalogId = 'virtual:catalog'
const sections = ['groups', 'parts', 'descriptions', 'examples']
const modules = new Map([...sections, 'expansions'].map(key => [`${catalogId}/${key}`, key]))
let catalog

function loadSections() {
  const { groups, parts, examples, expansions } = loadCatalog()
  const descriptions = {}
  for (const [id, { name, text, keywords, ...formula }] of Object.entries(parts)) {
    descriptions[id] = { name, text, keywords }
    parts[id] = formula
  }
  return { groups, parts, descriptions, examples, expansions }
}

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: { manualChunks: {
        katex: ['katex'],
        formulas: [`${catalogId}/parts`],
        descriptions: [`${catalogId}/descriptions`],
        examples: [`${catalogId}/examples`],
      } },
    },
  },
  plugins: [{
    name: 'math2code-content',
    resolveId(id) {
      if (id === catalogId || modules.has(id)) return '\0' + id
    },
    load(id) {
      if (id === '\0' + catalogId) {
        const imports = sections.map(key => `import ${key} from '${catalogId}/${key}'`)
        return [...imports,
          'for (const id in parts) Object.assign(parts[id], descriptions[id])',
          'export default { groups, parts, examples }',
        ].join('\n')
      }
      const key = modules.get(id.slice(1))
      if (key) {
        catalog ??= loadSections()
        return `export default ${JSON.stringify(catalog[key])}`
      }
    },
    configureServer(server) {
      server.watcher.on('all', (_, file) => {
        if (!file.startsWith(server.config.root + '/content/')) return
        catalog = undefined
        for (const name of modules.keys()) {
          const mod = server.moduleGraph.getModuleById('\0' + name)
          if (mod) server.moduleGraph.invalidateModule(mod)
        }
        server.ws.send({ type: 'full-reload' })
      })
    },
  }],
})

