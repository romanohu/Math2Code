import { lessons, groups, parts, exampleFor } from './model'

const symbols: Record<string, string> = {
  θ: 'theta', π: 'pi', ε: 'epsilon', ϵ: 'epsilon', δ: 'delta', λ: 'lambda', γ: 'gamma',
  μ: 'mu', σ: 'sigma', β: 'beta', α: 'alpha', η: 'eta', '∑': 'sum', '∇': 'nabla',
  '√': 'sqrt', '⋅': 'cdot', '×': 'times', '−': '-', '∞': 'infty', '∣': '|',
}

export function normalize(value: string) {
  return value.toLowerCase().replace(/ℓ/g, 'ell').normalize('NFKC')
    .replace(/[θπεϵδλγμσβαη∑∇√⋅×−∞∣]/g, char => symbols[char])
    .replace(/\\(?:left|right|bigg?|displaystyle|operatorname|mathrm|text|mathbf|mathbb|mathcal|mathit|mathsf|boldsymbol|quad|qquad|limits|[,;:!])/g, '')
    .replace(/\\[dt]frac/g, 'frac').replace(/\\(?:mid|vert)/g, '|')
    .replace(/\\top/g, 't').replace(/widehat/g, 'hat')
    .replace(/varepsilon/g, 'epsilon').replace(/[\s{}\\_$]/g, '')
}

const entries = lessons.flatMap(lesson => {
  const group = groups.find(g => g.lessons.includes(lesson))!
  return lesson.ids.map(id => {
    const item = parts[id]
    const example = exampleFor(lesson, id)
    const code = [...example.torch, ...example.scratch].filter(line => line.ids.includes(id))
      .map(line => line.code).join(' ')
    const titles = [item.name, item.symbol]
    if (id === lesson.root) titles.push(lesson.name, lesson.english)
    return {
      lesson, id, names: titles.map(normalize), keyword: normalize(item.keywords ?? ''),
      formula: normalize(item.tex), context: normalize(`${group.name} ${lesson.name} ${lesson.english}`),
      body: normalize(`${item.text} ${code}`),
    }
  })
})

export function search(query: string) {
  const term = normalize(query)
  if (!term) return []
  const words = query.trim().split(/\s+/).map(normalize).filter(Boolean)
  const matches = entries.map(entry => {
    const { names, keyword, formula, body, context, id, lesson } = entry
    let score = 0
    if (id === lesson.root && normalize(lesson.name) === term) score = 10
    else if (names.includes(term)) score = 9
    else if (names.some(name => name.startsWith(term))) score = 8
    else if (names.some(name => name.includes(term))) score = 7
    else if (keyword.includes(term)) score = 6
    else if (formula.includes(term)) score = 5
    else if (id === lesson.root && context.includes(term)) score = 4
    else if (body.includes(term)) score = 3
    else if (words.length > 1 && words.every(word => [context, ...names, keyword, formula, body].some(text => text.includes(word)))) {
      score = words.some(word => names.includes(word) && word !== normalize(lesson.name)) ? 2 : 1
    }
    return { ...entry, score }
  }).filter(entry => entry.score).sort((a, b) => b.score - a.score)
  const seen = new Set<string>()
  return matches.filter(({ id, lesson }) => {
    if (seen.has(id) && id !== lesson.root) return false
    seen.add(id)
    return true
  })
}

