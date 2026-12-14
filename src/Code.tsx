import { useState } from 'react'
import { Icon, PythonIcon, type IconName } from './Icon'
import { exampleFor, parts, type Lesson } from './model'

export function Copy({ value, label, text, icon = 'copy' }: {
  value: string, label: string, text?: string, icon?: IconName
}) {
  const [state, setState] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setState('コピーしました')
    } catch {
      setState('コピーできませんでした')
    }
    setTimeout(() => setState(''), 1600)
  }

  return <button className="icon-btn copy" aria-label={label} title={label} onClick={copy}>
    <Icon name={state === 'コピーしました' ? 'check' : icon} size={text ? 16 : 18} />
    {text}
    <span role="status">{state}</span>
  </button>
}

function highlight(source: string) {
  const tokens = source.split(/(#.*|'[^']*'|"[^"]*"|\b(?:import|from|def|return|in|for|with|as|if|else|True|False|None|class)\b|\b\d+\.?\d*(?:e-?\d+)?\b|\b\w+(?=\()|\btorch\b)/g)
  return tokens.map((token, i) => {
    if (i % 2 === 0) return token
    const type = token.startsWith('#') ? 'comment' : /^['"]/.test(token) ? 'string'
      : /^\d/.test(token) ? 'number' : token === 'torch' ? 'module'
      : tokens[i + 1].startsWith('(') ? 'fn' : 'keyword'
    return <span key={i} className={type}>{token}</span>
  })
}

export function Code({ lesson, active, select }: {
  lesson: Lesson, active: string, select: (id: string) => void
}) {
  const [mode, setMode] = useState<'torch' | 'scratch'>('torch')
  const [sample, setSample] = useState(false)
  const example = exampleFor(lesson, active)
  const rows = sample ? [...example[mode], { code: '', ids: [] }, ...example.sample] : example[mode]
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
      <pre><code>{rows.map(({ code, ids }, index) => {
        const id = ids.find(key => lesson.ids.includes(key))
        const selected = ids.includes(active)
        return <span key={index} className="line" data-number={index + 1}
          data-current={selected || undefined} data-tone={selected ? lesson.legend.indexOf(active) : undefined}
          title={id && parts[id].name} role={id && 'button'} tabIndex={id ? 0 : undefined}
          onClick={() => { if (id && !window.getSelection()?.toString()) select(id) }}
          onKeyDown={e => {
            if (id && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault()
              select(id)
            }
          }}>{highlight(code)}{index < rows.length - 1 ? '\n' : ''}</span>
      })}</code></pre>
      <button className="sample" aria-expanded={sample} onClick={() => setSample(!sample)}>
        <Icon name={sample ? 'down' : 'right'} size={16} />実行例
      </button>
    </div>
  </section>
}

