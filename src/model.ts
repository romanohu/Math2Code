import catalog from 'virtual:catalog'
import type { IconName } from './Icon'

interface Part {
  symbol: string
  name: string
  text: string
  formula: string
  tex: string
  compact?: string
  keywords?: string
  refs: string[]
  related: string[]
  example: string
}

interface Line {
  code: string
  ids: string[]
}

interface Example {
  torch: Line[]
  scratch: Line[]
  sample: Line[]
}

export interface Lesson {
  id: string
  name: string
  english: string
  paper?: { title: string, url: string, label?: '原論文' | '基礎論文' }
  root: string
  file: string
  legend: string[]
  ids: string[]
}

export interface Catalog {
  groups: { name: string, icon: IconName, lessons: Lesson[] }[]
  parts: Record<string, Part>
  examples: Record<string, Example>
}

export const { groups, parts, examples } = catalog
export const lessons = groups.flatMap(group => group.lessons)

export function children(lesson: Lesson, id: string) {
  return parts[id].refs.filter(key => key !== lesson.root)
}

export function pathTo(lesson: Lesson, id: string) {
  const paths = [[lesson.root]]
  const seen = new Set([lesson.root])
  for (const path of paths) {
    const parent = path.at(-1)!
    if (parent === id) return path
    for (const key of children(lesson, parent)) {
      if (!seen.has(key)) {
        seen.add(key)
        paths.push([...path, key])
      }
    }
  }
  return [lesson.root]
}

export function exampleFor(lesson: Lesson, id: string) {
  const local = examples[lesson.file]
  const standalone = lessons.some(page => page.root === id)
  if (!standalone && local?.torch.some(line => line.ids.includes(id))) return local
  return examples[parts[id].example]
}

export function relatedPages(lesson: Lesson, id: string) {
  const links: { page: Lesson, key: string }[] = []
  const roots = new Set(lessons.map(page => page.root))
  for (const page of lessons) {
    if (page === lesson) continue
    if (page.root === id || parts[id].related.includes(page.root)) {
      links.push({ page, key: page.root })
    } else if (id === lesson.root) {
      // A shared definition can live in a separate file. Stop at the next standalone page.
      const local = new Set([page.root])
      for (const key of local) {
        if (parts[key].refs.includes(id) || parts[key].related.includes(id)) {
          links.push({ page, key: parts[key].refs.includes(id) ? id : key })
          break
        }
        for (const ref of parts[key].refs) if (!roots.has(ref)) local.add(ref)
      }
    }
  }
  return links
}

