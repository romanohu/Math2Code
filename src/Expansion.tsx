import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import expansions from 'virtual:catalog/expansions'
import { type Lesson, parts } from './model'
import { layout } from './tex'
import { Dialog } from './Library'
import { Formula, SymbolMath } from './Formula'
import { Copy } from './Code'
import { Icon } from './Icon'

interface ExpansionProps {
  lesson: Lesson
  select: (id: string) => void
  close: () => void
}

export default function Expansion({ lesson, select, close }: ExpansionProps) {
  const steps = useMemo(() => expansions[lesson.root].map(layout), [lesson.root])
  const [step, setStep] = useState(steps.length)
  const selectedStep = useRef<HTMLButtonElement>(null)
  const [active, setActive] = useState('')
  const [narrow, setNarrow] = useState(false)
  const current = step ? steps[step - 1] : parts[lesson.root]
  const display = useMemo(() => narrow && current.compact ? { ...current, formula: current.compact } : current, [current, narrow])
  const viewport = useRef<HTMLDivElement>(null)
  const zoom = useRef<(factor?: number) => void>(() => {})
  const focus = useRef<(id: string) => void>(() => {})
  const [percent, setPercent] = useState(100)
  const dragged = useRef(false)

  useLayoutEffect(() => selectedStep.current?.focus({ preventScroll: true }), [step])

  useLayoutEffect(() => {
    const box = viewport.current!
    const math = box.querySelector<HTMLElement>('.formula')!
    const pointers = new Map<number, PointerEvent>()
    let x = 0, y = 0, scale = 1, fit = 1
    const limit = (n: number, max: number) => Math.max(-max, Math.min(max, n))

    // Keep the point under the cursor or between the fingers stationary when scaling.
    function move(next: number, dx = 0, dy = 0, cx = 0, cy = 0) {
      next = Math.min(3, Math.max(fit, next))
      const bounds = box.getBoundingClientRect()
      const ratio = next / scale
      const maxX = Math.max(0, (math.offsetWidth * next - bounds.width) / 2 + 20)
      const maxY = Math.max(0, (math.offsetHeight * next - bounds.height) / 2 + 20)
      x = limit(x * ratio + cx * (1 - ratio) + dx, maxX)
      y = limit(y * ratio + cy * (1 - ratio) + dy, maxY)
      scale = next
      math.style.transform = `translate(${x}px,${y}px) scale(${scale})`
      box.dataset.zoomed = String(scale > fit)
      setPercent(Math.round(scale * 100))
    }

    function reset() {
      if (!box.clientWidth || !box.clientHeight) return
      setNarrow(box.clientWidth < 820 && box.clientHeight > box.clientWidth * .7)
      const inset = box.clientWidth < 620 ? 28 : 56
      fit = Math.max(.01, Math.min(1, (box.clientWidth - inset) / math.offsetWidth,
        (box.clientHeight - Math.min(inset, box.clientHeight * .1)) / math.offsetHeight))
      x = y = 0
      move(fit)
    }
    zoom.current = factor => factor ? move(scale * factor) : reset()
    focus.current = id => {
      if (scale === fit && fit >= .5) return
      const target = math.querySelector<HTMLElement>(`[data-part="${id}"]`)
      if (!target) return
      const bounds = box.getBoundingClientRect()
      const rect = target.getBoundingClientRect()
      const next = Math.max(scale, Math.min(.85, (bounds.width - 44) / target.offsetWidth, (bounds.height - 44) / target.offsetHeight))
      const cx = rect.left + rect.width / 2 - bounds.left - bounds.width / 2
      const cy = rect.top + rect.height / 2 - bounds.top - bounds.height / 2
      move(next, -cx, -cy, cx, cy)
    }

    function wheel(event: WheelEvent) {
      event.preventDefault()
      if (!event.ctrlKey && Math.abs(event.deltaX) > Math.abs(event.deltaY)) return move(scale, -event.deltaX, -event.deltaY)
      const bounds = box.getBoundingClientRect()
      move(scale * Math.exp(-event.deltaY * (event.ctrlKey ? .01 : .002)), 0, 0,
        event.clientX - bounds.left - bounds.width / 2, event.clientY - bounds.top - bounds.height / 2)
    }
    function start(event: PointerEvent) {
      if (event.button !== 0) return
      if (!pointers.size) dragged.current = false
      pointers.set(event.pointerId, event)
      if (event.target instanceof Element) event.target.setPointerCapture(event.pointerId)
    }
    function drag(event: PointerEvent) {
      const previous = pointers.get(event.pointerId)
      if (!previous) return
      const dx = event.clientX - previous.clientX, dy = event.clientY - previous.clientY
      if (!dragged.current && Math.hypot(dx, dy) < 4) return
      dragged.current = true
      pointers.set(event.pointerId, event)
      if (pointers.size === 1) return move(scale, dx, dy)
      const other = [...pointers.values()].find(p => p !== event)!
      const distance = (p: PointerEvent) => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY)
      const bounds = box.getBoundingClientRect()
      move(scale * distance(event) / Math.max(1, distance(previous)), dx / 2, dy / 2,
        (previous.clientX + other.clientX - bounds.width) / 2 - bounds.left,
        (previous.clientY + other.clientY - bounds.height) / 2 - bounds.top)
    }
    function stop(event: PointerEvent) {
      pointers.delete(event.pointerId)
    }
    function keydown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      switch (event.key) {
        case '+': case '=': zoom.current(1.3); break
        case '-': zoom.current(1 / 1.3); break
        case '0': reset(); break
        case 'ArrowLeft': case 'ArrowRight': {
          const direction = event.key === 'ArrowLeft' ? -1 : 1
          const next = step + direction
          if (event.shiftKey) move(scale, -60 * direction)
          else if (next >= 0 && next <= steps.length) showStep(next)
          break
        }
        case 'ArrowUp': move(scale, 0, 60); break
        case 'ArrowDown': move(scale, 0, -60); break
        default: return
      }
      event.preventDefault()
    }
    const observer = new ResizeObserver(reset)
    observer.observe(box)
    observer.observe(math)
    reset()
    const dialog = box.closest('dialog')!
    dialog.addEventListener('keydown', keydown)
    box.addEventListener('wheel', wheel, { passive: false })
    box.addEventListener('pointerdown', start)
    box.addEventListener('pointermove', drag)
    box.addEventListener('pointerup', stop)
    box.addEventListener('pointercancel', stop)
    return () => {
      observer.disconnect()
      dialog.removeEventListener('keydown', keydown)
      box.removeEventListener('wheel', wheel)
      box.removeEventListener('pointerdown', start)
      box.removeEventListener('pointermove', drag)
      box.removeEventListener('pointerup', stop)
      box.removeEventListener('pointercancel', stop)
    }
  }, [display, step, steps])

  const highlight = (id: string) => setActive(id === active ? '' : id)
  function showStep(index: number) {
    const next = index ? steps[index - 1] : parts[lesson.root]
    setActive(id => next.formula.includes(`@${id}{`) ? id : '')
    setStep(index)
  }

  return <Dialog label={`${lesson.name}の展開`} close={close}>
    <div className="expansion">
      <div className="dialog-head">
        <h2><Icon name="function" size={21} />{lesson.name}</h2>
        {active ? <button className="selection" data-tone={lesson.legend.indexOf(active)} onClick={() => select(active)}>
          <strong>{parts[active].name}</strong>解説と実装<Icon name="right" size={15} />
        </button> : <span>{parts[lesson.root].name}</span>}
        <Copy value={current.tex} label="TeXをコピー" text="TeX" />
        <button className="icon-btn" aria-label="閉じる" onClick={close}><Icon name="close" /></button>
      </div>
      <div className="equation" ref={viewport}
        onClickCapture={event => { if (dragged.current && event.detail) event.stopPropagation() }}>
        <Formula lesson={lesson} partId={lesson.root} expanded={display} active={active} select={highlight} />
      </div>
      <div className="legend">
        {lesson.legend.map((id, index) => display.formula.includes(`@${id}{`) && <button key={id} data-tone={index}
          aria-pressed={id === active} onClick={() => { if (id === active) zoom.current(); else focus.current(id); highlight(id) }}>
          <SymbolMath tex={parts[id].symbol} />{parts[id].name}
        </button>)}
      </div>
      <div className="expansion-tools">
        <div className="switch" role="group" aria-label="展開の深さ" aria-keyshortcuts="ArrowLeft ArrowRight">
          {[0, ...steps.map((_, i) => i + 1)].map(i => <button key={i} aria-pressed={step === i}
            ref={step === i ? selectedStep : undefined} onClick={() => showStep(i)}>
            {i === 0 ? '原式' : `${i}段`}
          </button>)}
        </div>
        <div className="zoom">
          <button className="icon-btn" aria-label="縮小" onClick={() => zoom.current(1 / 1.3)}><Icon name="minus" /></button>
          <button aria-label="全体を表示" title="全体を表示" onClick={() => zoom.current()}>{percent}%</button>
          <button className="icon-btn" aria-label="拡大" onClick={() => zoom.current(1.3)}><Icon name="plus" /></button>
        </div>
      </div>
    </div>
  </Dialog>
}
