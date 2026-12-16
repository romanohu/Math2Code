import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import katex from 'katex'
import { layout, plainTex } from '../src/tex.ts'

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

// Only a definition of this exact symbol can replace it in another expression.
// Keep indexed expressions, constraints and numerical examples out of automatic substitution.
function substitution({ formula, expanded, inline }, full = false) {
  if (inline === false) return
  const definition = (full ? expanded : formula)?.match(/^([^=]+?)\s*=\s*(.+)$/)
  if (!definition) return
  const [, lhs, rhs] = definition
  const call = lhs.match(/^@self(\(@?\w+(?:,\w+)*\))?$/)
  if (!inline && !call) return
  let expression = ''
  let depth = 0
  let outer = ''
  for (const token of rhs.match(/\\[{}]|\\[a-zA-Z]+|./g)) {
    if (!depth && (token === '=' || /^\\(?:q?quad|approx)$/.test(token))) break
    expression += token
    if (['{', '(', '[', '\\{', '\\begin'].includes(token)) depth++
    if (!depth) outer += token
    if (['}', ')', ']', '\\}', '\\end'].includes(token)) depth--
  }
  const refs = Array.from(expression.matchAll(/@([a-zA-Z][a-zA-Z0-9]*)/g), match => match[1])
  if ((!inline && !full && !refs.length) || refs.includes('self') || /[<>]|\\(?:Rightarrow|Longrightarrow|leq?|geq?|sim)\b/.test(outer)) return
  const body = expression.trim().replace(/^\\allowbreak|\\allowbreak$/g, '').trim().replace(/(?:\\,)?,$/, '')
  if (!body) return
  const wrap = body.includes('\\allowbreak') && outer.includes('\\allowbreak')
  return { body, wrap, group: /[+-]/.test(outer), refs, argument: call?.[1] }
}

function compilePart(id, source, steps) {
  const item = source[id]
  const where = `${item.file} / ${id}`
  function expand(text, stack, level = 0) {
    return text.replace(/@([a-zA-Z][a-zA-Z0-9]*)(\{|\(@?\w+(?:,\w+)*\))?/g, (token, name, suffix, index) => {
      const key = name === 'self' ? id : name
      check(Object.hasOwn(source, key), `${where} — 未定義の参照 @${key}`)
      if (suffix === '{') return `@${key}{`
      const target = source[key]
      const rule = level > 1 && target.full ? target.full : target.rule
      // Only consume a function's argument when it matches the definition exactly.
      if (suffix && (!level || key === id || suffix !== rule?.argument)) {
        return expand('@' + name, stack) + expand(suffix, stack, level)
      }
      if (!level) {
        check(!stack.includes(key), `${where} — symbol の循環参照 ${[...stack, key].join(' → ')}`)
        return `@${key}{${expand(target.symbol, [...stack, key])}}`
      }
      // Keep the output, a function being called, and any recursive reference intact.
      const tail = text.slice(index + token.length).replace(/^(?:\s|\\allowbreak)*/, '')
      const output = /^(=|\\gets\b)/.test(tail) ||
        /^}+(?:\s|\\allowbreak)*=/.test(tail) && /@self\{[^=]*$/.test(text.slice(0, index))
      if (key === id || stack.includes(key) || output) return expand(token, [])
      const call = /^(?:\\(?:!|left|[bB]igg?)\s*)*[(\[_]/.test(tail)
      if (!rule || rule.argument !== suffix || call || rule.refs.some(ref => ref === id || stack.includes(ref))) {
        if (suffix) return expand(token, [])
        return `@${key}{${expand(target.symbol, [...stack, key], level)}}`
      }
      let body = expand(rule.body, [...stack, key], level - 1)
      // A line break in a nested fraction or bracket belongs to the inner expression.
      if (rule.wrap) body = '\\begin{gathered}' + body + '\\end{gathered}'
      const delimited = (text[index - 1] === '{' && tail.startsWith('}')) ||
        (text[index - 1] === '(' && /^(?:\\right)?\)/.test(tail))
      if (!delimited && (rule.group || tail.startsWith('^'))) body = '\\left(' + body + '\\right)'
      return `@${key}{${body}}`
    })
  }

  const symbol = expand(item.symbol, [id])
  const marked = item.formula ? expand(item.formula, []) : symbol
  const { formula, compact, tex } = layout(marked)
  const refs = [...new Set(Array.from(formula.matchAll(/@(\w+)\{/g), match => match[1]))]
    .filter(key => key !== id)
  const short = item.short ?? plainTex(symbol)
  const layouts = [{ formula, compact, tex }]
  if (steps) {
    for (let level = 1; ; level++) {
      const expression = expand(item.expanded ?? item.formula ?? item.symbol, [], level)
      const next = layout(expression)
      if (next.formula === layouts.at(-1).formula) break
      steps.push(expression)
      layouts.push(next)
    }
  }
  try {
    katex.renderToString(short)
    for (const step of layouts) {
      katex.renderToString(step.tex)
      for (const value of [step.formula, step.compact].filter(Boolean)) {
        katex.renderToString(value.replace(/@(\w+)\{/g, '\\htmlData{part=$1}{'), {
          displayMode: true, strict: false, trust: ctx => ctx.command === '\\htmlData',
        })
      }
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

function pythonSample(sample) {
  if (typeof sample !== 'string') return sample
  return sample
    .replace(/\btorch\.tensor\(([^()=]+?)(?:,\s*dtype=[\w.]+)?\)/g, '$1')
    .replace(/\btorch\.(zeros|zeros_like|ones|ones_like|eye|arange|diag|full|full_like|linspace)\(/g, '$1(')
}

// Shared lessons keep their imports local when embedded in another example.
function scratchHelpers(dir, examples, parts) {
  const helpers = new Map()
  function register(lines, file) {
    const definitions = lines.filter(line => line.code.startsWith('def '))
    const name = definitions[0]?.code.match(/^def (\w+)\(/)?.[1]
    check(name && definitions.length === 1 && !helpers.has(name), `${file} — 共有する関数の定義がないか重複`)
    const start = lines.indexOf(definitions[0])
    const imports = lines.slice(0, start).filter(line => line.code).map(line => '    ' + line.code)
    const body = lines.slice(start).map(line => line.code)
    body.splice(1, 0, ...imports)
    helpers.set(name, body.map(code => ({ code, ids: [] })))
  }
  const file = join(dir, 'scratch.py')
  for (const block of readFileSync(file, 'utf8').split(/\n(?=def )/)) register(codeLines(block, file, parts), file)
  for (const [path, example] of Object.entries(examples)) {
    if (example.shared) register(example.scratch, path)
  }
  return helpers
}

function includeHelpers(example, helpers, file) {
  const defined = new Set(example.scratch.map(line => line.code.match(/^def (\w+)\(/)?.[1]))
  function collect(lines, blocks = []) {
    for (const { code } of lines) {
      check(!/\b(torch|numpy|scipy)\b|\b(np|F)\./.test(code), `${file} — スクラッチの実装と実行例にはPython標準ライブラリだけを使用`)
      for (const [, name] of code.matchAll(/(?<![\w.])([a-zA-Z_]\w*)\(/g)) {
        if (defined.has(name) || !helpers.has(name)) continue
        defined.add(name)
        const body = helpers.get(name)
        blocks.push(body)
        collect(body, blocks)
      }
    }
    return blocks
  }
  const blank = { code: '', ids: [] }
  const functions = collect(example.scratch)
  const inputs = collect(example.scratchSample)
  example.scratch = [...example.scratch, ...functions.flatMap(body => [blank, ...body])]
  example.scratchSample = [...inputs.flatMap(body => [...body, blank]), ...example.scratchSample]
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
  const result = { sample: examples[file].sample, scratchSample: examples[file].scratchSample }
  for (const mode of ['torch', 'scratch']) {
    const imports = new Map(), body = []
    for (const path of files) {
      body.push({ code: '', ids: [] })
      for (const line of examples[path][mode]) {
        if (/^(import|from) /.test(line.code)) imports.set(line.code, line)
        else if (line.code || body.at(-1).code) body.push(line)
      }
    }
    result[mode] = imports.size ? [...imports.values(), ...body] : body.slice(1)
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
      check(item.expanded === undefined || typeof item.expanded === 'string' && item.expanded.trim(), `${file} / ${id} — expanded には展開式を指定`)
      check(item.inline === undefined || typeof item.inline === 'boolean', `${file} / ${id} — inline は true または false`)
      source[id] = { ...item, file }
    }
    if (example) examples[file] = example
  }

  const expansions = Object.fromEntries(groups.flatMap(group => group.lessons.map(page => [page.root, []])))
  for (const item of Object.values(source)) {
    item.full = substitution(item, true)
    item.rule = substitution(item) ?? item.full
  }
  const definitions = new Map()
  for (const id of Object.keys(source)) {
    const part = compilePart(id, source, expansions[id])
    parts[id] = part
    if (source[id].formula) {
      const key = part.tex.replace(/\s/g, '')
      const other = definitions.get(key)
      check(!other, `${part.example} / ${id} — ${parts[other]?.example} の @${other} と同じ定義`)
      definitions.set(key, id)
    }
  }
  for (const [file, example] of Object.entries(examples)) {
    example.scratchSample ??= pythonSample(example.sample)
    for (const key of ['torch', 'scratch', 'sample', 'scratchSample']) example[key] = codeLines(example[key], file, parts)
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
      page.expandable = expansions[root].length > 0
      for (const step of expansions[root]) {
        for (const [, key] of step.matchAll(/@(\w+)\{/g)) {
          check(ids.has(key), `${file} — 展開式の @${key} が主式にない`)
        }
      }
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
  const helpers = scratchHelpers(dir, examples, parts)
  for (const file of Object.keys(examples)) {
    resolved[file] = includeExamples(file, examples, parts)
    includeHelpers(resolved[file], helpers, file)
  }
  return { groups: groups.filter(group => group.lessons.length), parts, examples: resolved, expansions }
}

