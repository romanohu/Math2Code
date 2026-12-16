import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import katex from 'katex'
import { type Lesson, parts } from './model'

export function SymbolMath({ tex }: { tex: string }) {
  const html = useMemo(() => katex.renderToString(tex), [tex])
  return <span className="symbol" dangerouslySetInnerHTML={{ __html: html }} />
}

interface FormulaProps {
  lesson: Lesson
  partId: string
  active: string
  select: (id: string) => void
  expanded?: { formula: string, tex: string }
}

export function Formula({ lesson, partId, active, select, expanded }: FormulaProps) {
  const container = useRef<HTMLDivElement>(null)
  const touchTarget = useRef<Element | null>(null)
  const [narrow, setNarrow] = useState(false)
  const item = parts[partId]
  const formula = expanded?.formula ?? (narrow && item.compact ? item.compact : item.formula)
  const html = useMemo(() => {
    const marked = formula.replace(/@(\w+)\{/g, (_, key) =>
      `\\htmlData{part=${key},tone=${lesson.legend.indexOf(key)}}{`)
    const markup = katex.renderToString(marked, {
      displayMode: true, output: 'html', strict: false,
      trust: context => context.command === '\\htmlData',
    })
    return { __html: markup }
  }, [lesson, formula])

  useLayoutEffect(() => {
    const box = container.current!
    const content = box.querySelector<HTMLElement>('.katex-html')!
    content.removeAttribute('aria-hidden')
    const seen = new Set<string>()
    content.querySelectorAll<HTMLElement>('[data-part]').forEach(node => {
      const key = node.dataset.part!
      node.title = parts[key].name
      node.setAttribute('role', 'button')
      node.setAttribute('aria-label', node.title)
      node.setAttribute('aria-pressed', String(active === key))
      if (!seen.has(key)) node.tabIndex = 0
      seen.add(key)
    })
    if (expanded) return

    const fit = () => {
      if (item.compact) setNarrow(box.clientWidth < (partId === lesson.root ? 575 : 340))
      content.style.fontSize = ''
      const limit = box.clientWidth - 4
      if (limit <= 0) return
      let scale = 1
      // KaTeX mixes em units with fixed-size rules and browser-rounded glyphs.
      for (let pass = 0; pass < 2; pass++) {
        const width = content.getBoundingClientRect().width
        if (width <= limit) break
        scale *= limit / width
        content.style.fontSize = `${scale}em`
      }
    }
    const resize = new ResizeObserver(fit)
    resize.observe(box)
    fit()
    document.fonts.addEventListener('loadingdone', fit)
    return () => {
      resize.disconnect()
      document.fonts.removeEventListener('loadingdone', fit)
    }
  }, [active, lesson, partId, html, expanded])

  function activate(target: EventTarget) {
    const key = (target as HTMLElement).closest<HTMLElement>('[data-part]')?.dataset.part
    if (key) select(key)
  }

  return <div className="formula" ref={container} aria-label={expanded?.tex ?? item.tex}
    onPointerDown={e => {
      // A browser can retarget a tap to a nearby symbol on the next line.
      touchTarget.current = e.pointerType === 'touch' ? document.elementFromPoint(e.clientX, e.clientY) : null
    }}
    onPointerCancel={() => { touchTarget.current = null }}
    onClick={e => {
      activate(touchTarget.current ?? e.target)
      touchTarget.current = null
    }}
    onKeyDown={e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        activate(e.target)
      }
    }}
    dangerouslySetInnerHTML={html}
  />
}

