import { useEffect, useRef, useState, type ReactNode } from 'react'
import mark from '../mark.svg'
import { Icon } from './Icon'
import { groups, lessons, parts, type Lesson } from './model'
import { search } from './search'
import { SymbolMath } from './Formula'

export type LibraryMode = 'all' | 'saved' | 'search'

export function Sidebar({ current, hide, open, navigate }: {
  current: Lesson, hide: () => void, open: (view: LibraryMode) => void, navigate: (lesson: Lesson) => void
}) {
  return <nav aria-label="数式ライブラリ">
    <div className="brand">
      <img src={mark} width="34" height="34" alt="" />Math2Code
      <button className="icon-btn" onClick={hide} aria-label="サイドバーを閉じる"><Icon name="panel" size={19} /></button>
    </div>
    <div className="side-scroll">
      <button className="nav-link" onClick={() => open('all')}><Icon name="grid" />すべての数式</button>
      <button className="nav-link" onClick={() => open('saved')}><Icon name="bookmark" />ブックマーク</button>
      <div className="side-label">トピック</div>
      {groups.map((group, i) => <details key={group.name} open={i < 3 || group.lessons.some(item => item === current)}>
        <summary className="nav-link"><Icon name={group.icon} />{group.name}<Icon name="right" size={15} /></summary>
        <div className="nav-list">
          {group.lessons.map(item =>
            <button key={item.id} aria-current={item === current ? 'page' : undefined} onClick={() => navigate(item)}>
              {item.name}
            </button>)}
        </div>
      </details>)}
    </div>
  </nav>
}

export function Dialog({ label, close, children }: {
  label: string, close: () => void, children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={dialog} aria-label={label} onCancel={close}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    {children}
  </dialog>
}

const labels = { all: 'すべての数式', saved: 'ブックマーク', search: '数式を検索' }

export function Library({ mode, saved, navigate, close }: {
  mode: LibraryMode, saved: string[], navigate: (lesson: Lesson, part?: string) => void, close: () => void
}) {
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const items = query.trim() ? search(query) : lessons
    .filter(lesson => mode !== 'saved' || saved.includes(lesson.id))
    .map(lesson => ({ lesson, id: lesson.root }))

  const choose = (index: number) => {
    const item = items[index]
    if (item) navigate(item.lesson, query.trim() ? item.id : undefined)
  }

  useEffect(() => {
    list.current?.children[cursor]?.scrollIntoView({ block: 'nearest' })
  }, [cursor, query])

  return <Dialog label={labels[mode]} close={close}>
    <div className="library" onKeyDown={e => {
      if (e.nativeEvent.isComposing) return
      if (items.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault()
        setCursor((cursor + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length)
      }
      if (e.key === 'Enter' && e.target instanceof HTMLInputElement) choose(cursor)
    }}>
      <div className="dialog-head">
        {mode === 'search' ? <>
          <Icon name="search" size={20} />
          <input aria-label="検索" placeholder="数式名・記号・TeX で検索" value={query}
            onChange={e => { setQuery(e.target.value); setCursor(0) }} autoComplete="off" spellCheck="false" />
        </> : <h2>{labels[mode]}</h2>}
        <button className="icon-btn" onClick={close} aria-label="閉じる"><Icon name="close" /></button>
      </div>
      <div className="results" ref={list}>
        {items.map(({ lesson, id }, index) => {
          const item = parts[id]
          return <button key={lesson.id + '/' + id} data-active={mode === 'search' && index === cursor}
            onClick={() => choose(index)}>
            <SymbolMath tex={item.symbol} />
            <span><b>{id === lesson.root ? lesson.name : item.name}</b>
              <small>{id === lesson.root ? lesson.english : lesson.name}</small></span>
            <Icon name="right" size={16} />
          </button>
        })}
        {!items.length && <p>{mode === 'saved' ? 'ブックマークはありません' : '該当する数式がありません'}</p>}
      </div>
    </div>
  </Dialog>
}

