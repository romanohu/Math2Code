import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import katex from 'katex'

function check(condition, message) {
  if (!condition) throw new Error(message)
}

function read(path) {
  try {
    return parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw new Error(`${path}\n${error.message}`)
  }
}

// Strip only our reference braces. Ordinary TeX groups, including nested ones, stay intact.
function plainTex(formula) {
  const groups = []
  return formula.replace(/@\w+\{|\\[{}]|[{}]/g, token => {
    if (token.startsWith('\\')) return token
    if (token === '}') return groups.pop() ? '' : token
    const marked = token.startsWith('@')
    groups.push(marked)
    return marked ? '' : token
  })
}

function compilePart(id, source) {
  const item = source[id]
  const where = `${item.file} / ${id}`
  function expand(text, stack) {
    return text.replace(/@([a-zA-Z][a-zA-Z0-9]*)(\{)?/g, (_, name, brace) => {
      const key = name === 'self' ? id : name
      check(Object.hasOwn(source, key), `${where} — 未定義の参照 @${key}`)
      if (brace) return `@${key}{`
      check(!stack.includes(key), `${where} — symbol の循環参照 ${[...stack, key].join(' → ')}`)
      return `@${key}{${expand(source[key].symbol, [...stack, key])}}`
    })
  }

  const symbol = expand(item.symbol, [id])
  const marked = item.formula ? expand(item.formula, []) : symbol
  const formula = marked.replaceAll('\\allowbreak', '')
  const compact = marked !== formula
    ? `\\begin{gathered}${marked.replaceAll('\\allowbreak', '\\\\[5pt]')}\\end{gathered}` : undefined
  const refs = [...new Set(Array.from(formula.matchAll(/@(\w+)\{/g), match => match[1]))]
    .filter(key => key !== id)
  const tex = plainTex(formula)
  const short = item.short ?? plainTex(symbol)
  try {
    katex.renderToString(short)
    katex.renderToString(tex)
    for (const value of [formula, compact].filter(Boolean)) {
      katex.renderToString(value.replace(/@(\w+)\{/g, '\\htmlData{part=$1}{'), {
        displayMode: true, strict: false, trust: ctx => ctx.command === '\\htmlData',
      })
    }
  } catch (error) {
    throw new Error(`${where} — ${error.message}`)
  }
  return { name: item.name, symbol: short, formula, compact, tex, refs, text: item.text,
    keywords: item.keywords, related: item.related ?? [], example: item.file }
}

function codeLines(text, file, parts) {
  check(typeof text === 'string' && text.trim(), `${file} — 実装例が空`)
  return text.trimEnd().split('\n').map(line => {
    const tags = line.match(/\s+#\s*(@\w+(?:\s+@\w+)*)\s*$/)
    const ids = tags ? tags[1].split(/\s+/).map(tag => tag.slice(1)) : []
    for (const id of ids) check(Object.hasOwn(parts, id), `${file} — コードの参照 @${id} が未定義`)
    return { code: tags ? line.slice(0, tags.index) : line, ids }
  })
}

function includeExamples(file, examples, parts) {
  const files = new Set()
  function visit(path, stack) {
    check(!stack.includes(path), `${file} — example.uses の循環参照 ${[...stack, path].join(' → ')}`)
    if (files.has(path)) return
    files.add(path)
    const uses = examples[path].uses ?? []
    check(Array.isArray(uses), `${path} — example.uses には数式IDの配列を指定`)
    for (const id of uses) {
      const target = parts[id]?.example
      check(examples[target], `${path} — 参照先 @${id} の実装例がない`)
      visit(target, [...stack, path])
    }
  }
  visit(file, [])
  const result = { sample: examples[file].sample }
  for (const mode of ['torch', 'scratch']) {
    const imports = new Map(), body = []
    for (const path of files) {
      body.push({ code: '', ids: [] })
      for (const line of examples[path][mode]) {
        if (/^(import|from) /.test(line.code)) imports.set(line.code, line)
        else if (line.code || body.at(-1).code) body.push(line)
      }
    }
    result[mode] = [...imports.values(), ...body]
  }
  return result
}

export function loadCatalog(dir = 'content') {
  const topics = read(join(dir, 'topics.yaml'))
  const source = {}, parts = {}, examples = {}
  const groups = topics.map(topic => ({ ...topic, lessons: [] }))
  const pages = new Set()
  const papers = new Map()
  for (const path of readdirSync(dir, { recursive: true }).sort()) {
    if (!path.endsWith('.yaml') || path === 'topics.yaml') continue
    const file = path.replaceAll('\\', '/')
    const { page, formulas, example } = read(join(dir, path))
    if (page) {
      const group = groups.find(group => group.id === file.split('/')[0])
      const id = file.split('/').at(-1).slice(0, -5)
      check(group && /^[a-z][a-z0-9-]*$/.test(id) && !pages.has(id), `${file} — 分類の指定ミス，ページIDの形式エラーまたは重複`)
      check(page.name && page.english && page.root && Array.isArray(page.legend) && page.legend.length, `${file} — page の必須項目が不足`)
      if (page.paper !== undefined && typeof page.paper !== 'string') {
        const paper = page.paper
        check(typeof paper?.title === 'string' && paper.title.trim(), `${file} — paper.title に論文名が必要`)
        const url = typeof paper.url === 'string' && URL.parse(paper.url)
        check(url && url.protocol === 'https:' && !url.username && !url.password, `${file} — paper.url に公開用のHTTPS URLを指定`)
        check(paper.label === undefined || ['原論文', '基礎論文', '原典'].includes(paper.label), `${file} — paper.label は原論文，基礎論文，原典のいずれか`)
        papers.set(page.root, paper)
      }
      pages.add(id)
      group.lessons.push({ ...page, id, file })
    }
    for (const [id, item] of Object.entries(formulas ?? {})) {
      check(/^[a-zA-Z][a-zA-Z0-9]*$/.test(id) && id !== 'self', `${file} — 数式ID ${id} が不正`)
      check(!Object.hasOwn(source, id), `${file} — 数式ID ${id} は ${source[id]?.file} で定義済み`)
      check([item.name, item.symbol, item.text].every(value => typeof value === 'string' && value.trim()), `${file} / ${id} — name，symbol，text が必要`)
      source[id] = { ...item, file }
    }
    if (example) examples[file] = example
  }

  const definitions = new Map()
  for (const id of Object.keys(source)) {
    const part = compilePart(id, source)
    parts[id] = part
    if (source[id].formula) {
      const key = part.tex.replace(/\s/g, '')
      const other = definitions.get(key)
      check(!other, `${part.example} / ${id} — ${parts[other]?.example} の @${other} と同じ定義`)
      definitions.set(key, id)
    }
  }
  for (const [file, example] of Object.entries(examples)) {
    for (const key of ['torch', 'scratch', 'sample']) example[key] = codeLines(example[key], file, parts)
    const ids = mode => new Set(example[mode].flatMap(line => line.ids))
    const torch = ids('torch'), scratch = ids('scratch')
    for (const id of new Set([...torch, ...scratch])) {
      check(torch.has(id) && scratch.has(id), `${file} — # @${id} が片方の実装にしかない`)
    }
  }
  const roots = new Set()
  const visited = new Set()
  for (const group of groups) {
    group.lessons.sort((a, b) => (a.order ?? 100) - (b.order ?? 100))
    for (const page of group.lessons) {
      const { root, file, legend } = page
      if (typeof page.paper === 'string') {
        const paper = page.paper.startsWith('@') && papers.get(page.paper.slice(1))
        check(paper, `${file} — 論文の参照先 ${page.paper} が見つからない`)
        page.paper = paper
      }
      check(Object.hasOwn(parts, root) && !roots.has(root), `${file} — root の ${root} が未定義または重複`)
      check(parts[root].formula.includes(`@${root}{`), `${parts[root].example} / ${root} — 主式の選択位置を @self で指定`)
      roots.add(root)
      const ids = new Set([root])
      for (const id of ids) {
        visited.add(id)
        for (const ref of parts[id].refs) ids.add(ref)
      }
      page.ids = [...ids]
      check(new Set(legend).size === legend.length && legend.length <= 4, `${file} — legend は異なる1〜4項`)
      for (const id of legend) check(parts[root].refs.includes(id), `${file} — legend の ${id} が主式にない`)
    }
  }
  for (const [id, part] of Object.entries(parts)) {
    const where = `${part.example} / ${id}`
    check(visited.has(id), `${where} — どのページからも参照されていない`)
    for (const target of part.related) check(roots.has(target), `${where} — 関連するページ ${target} がない`)
    check(examples[part.example]?.torch.some(line => line.ids.includes(id)), `${where} — 実装例に # @${id} がない`)
  }
  const resolved = {}
  for (const [file, example] of Object.entries(examples)) {
    resolved[file] = example.uses === undefined ? example : includeExamples(file, examples, parts)
  }
  return { groups: groups.filter(group => group.lessons.length), parts, examples: resolved }
}

