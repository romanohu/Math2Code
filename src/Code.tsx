import { useEffect, useState } from 'react'
import { Icon, PythonIcon, type IconName } from './Icon'
import { exampleFor, parts, type Lesson } from './model'

export function Copy({ value, label, text, icon = 'copy' }: {
  value: string, label: string, text?: string, icon?: IconName
}) {
  const [state, setState] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setState('コピー完了')
    } catch {
      setState('コピーに失敗')
    }
    setTimeout(() => setState(''), 1600)
  }

  return <button className="icon-btn copy" aria-label={label} title={label} onClick={copy}>
    <Icon name={state === 'コピー完了' ? 'check' : icon} size={text ? 16 : 18} />
    {text}
    <span role="status">{state}</span>
  </button>
}

interface Jump {
  source: HTMLButtonElement
  target: number
  top: number
  left: number
}

function highlight(source: string, definitions: Map<string, number>, jump: (from: HTMLButtonElement, to: number) => void) {
  const tokens = source.split(/(#.*|'[^']*'|"[^"]*"|\b(?:import|from|def|return|in|for|with|as|if|elif|else|True|False|None|class|and|or|not|break|continue|lambda|raise)\b|\b\d+\.?\d*(?:e-?\d+)?\b|\b\w+(?=\()|\btorch\b)/g)
  return tokens.map((token, i) => {
    if (i % 2 === 0) return token
    const type = token.startsWith('#') ? 'comment' : /^['"]/.test(token) ? 'string'
      : /^\d/.test(token) ? 'number' : token === 'torch' ? 'module'
      : tokens[i + 1].startsWith('(') ? 'fn' : 'keyword'
    const target = definitions.get(token)
    if (type === 'fn' && target !== undefined && !tokens[i - 1].endsWith('.') && !/^\s*def /.test(source)) {
      return <button key={i} className="fn" title={token + ' の定義へ'} onClick={event => {
        event.stopPropagation()
        jump(event.currentTarget, target)
      }}>{token}</button>
    }
    return <span key={i} className={type}>{token}</span>
  })
}

export function Code({ lesson, active, select }: {
  lesson: Lesson, active: string, select: (id: string) => void
}) {
  const [mode, setMode] = useState<'torch' | 'scratch'>('torch')
  const [sample, setSample] = useState(false)
  const [jumps, setJumps] = useState<Jump[]>([])
  const example = exampleFor(lesson, active)
  useEffect(() => setJumps([]), [example, mode, sample])
  const last = jumps.at(-1)

  function jump(source: HTMLButtonElement, target: number) {
    const line = source.closest('code')?.children[target]
    if (!(line instanceof HTMLElement)) return
    setJumps([...jumps, { source, target, top: window.scrollY, left: source.closest('pre')!.scrollLeft }])
    line.focus({ preventScroll: true })
    line.scrollIntoView({ block: 'center', inline: 'start' })
  }
  function back() {
    if (!last) return
    setJumps(jumps.slice(0, -1))
    last.source.focus({ preventScroll: true })
    last.source.closest('pre')?.scrollTo(last.left, 0)
    window.scrollTo(0, last.top)
    last.source.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  const input = mode === 'scratch' ? example.scratchSample : example.sample
  const rows = sample ? [...example[mode], { code: '', ids: [] }, ...input] : example[mode]
  const definitions = new Map<string, number>()
  if (mode === 'scratch') rows.forEach(({ code }, i) => {
    const name = code.match(/^\s*def (\w+)\(/)?.[1]
    if (name) definitions.set(name, i)
  })
  const code = rows.map(line => line.code).join('\n')
  return <section className="implementation">
    <div className="section-head">
      <h2><Icon name="code" size={21} />実装</h2>
      <div className="switch" aria-label="実装方法">
        <button aria-pressed={mode === 'torch'} onClick={() => setMode('torch')}>PyTorch</button>
        <button aria-pressed={mode === 'scratch'} onClick={() => setMode('scratch')}>スクラッチ</button>
      </div>
    </div>
    <div className="editor">
      <div className="editor-head">
        <PythonIcon />Python
        <Copy value={code} label="コードをコピー" />
      </div>
      <pre onKeyDown={event => { if (event.key === 'Escape') back() }}>
        <code>{rows.map(({ code, ids }, index) => {
          const id = ids.find(key => lesson.ids.includes(key))
          const selected = ids.includes(active)
          return <span key={index} className="line" data-number={index + 1}
            data-current={selected || undefined} data-tone={selected ? lesson.legend.indexOf(active) : undefined}
            title={id && parts[id].name} tabIndex={mode === 'scratch' && /^\s*def /.test(code) ? -1 : undefined}
            onClick={() => { if (id && !window.getSelection()?.toString()) select(id) }}>
            {last?.target === index
              ? <button className="line-back" aria-label="呼び出し元に戻る" title="呼び出し元に戻る（Esc）"
                  onClick={event => { event.stopPropagation(); back() }}><Icon name="enter" size={16} /></button>
              : id && <button className="line-select" aria-label={parts[id].name} />}
            {highlight(code, definitions, jump)}{index < rows.length - 1 ? '\n' : ''}</span>
        })}</code>
      </pre>
      <button className="sample" aria-expanded={sample} onClick={() => setSample(!sample)}>
        <Icon name={sample ? 'down' : 'right'} size={16} />実行例
      </button>
    </div>
  </section>
}

