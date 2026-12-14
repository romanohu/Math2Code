import { Fragment, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import 'katex/dist/katex.min.css'
import './style.css'
import { groups, lessons, parts, children, pathTo, relatedPages, type Lesson } from './model'
import { Icon } from './Icon'
import { Formula, SymbolMath } from './Formula'
import { Code, Copy } from './Code'
import { Dialog, Library, Sidebar, type LibraryMode } from './Library'

function locationState() {
  const [slug, key] = location.hash.slice(1).split('/')
  const lesson = lessons.find(item => item.id === slug) ?? lessons[0]
  const active = lesson.ids.includes(key) ? key : lesson.legend[0]
  return { lesson, active }
}

function Details({ lesson, active, select }: {
  lesson: Lesson, active: string, select: (id: string) => void
}) {
  const item = parts[active]
  const details = children(lesson, active)
  const links = relatedPages(lesson, active)
  const path = pathTo(lesson, active)

  return <section className="detail">
    <div className="section-head">
      <h2><Icon name="split" size={21} />数式の分解</h2>
    </div>
    <div className="detail-card" aria-live="polite">
      <div className="part-path">
        {path.map((id, i) => <Fragment key={id}>
          {i > 0 && <Icon name="right" size={15} />}
          {id === active ? <h3 data-tone={lesson.legend.indexOf(id)}>{parts[id].name}</h3>
            : <button onClick={() => select(id)}>{id === lesson.root ? '式全体' : parts[id].name}</button>}
        </Fragment>)}
      </div>
      {active !== lesson.root && <Formula lesson={lesson} partId={active}
        active={active} select={select} />}
      <p>{item.text}</p>
      {links.length > 0 && <div className="related">
        {links.map(({ page, key }) =>
          <a key={page.id} href={`#${page.id}/${key}`}>
            {page.name}<Icon name="arrow" size={14} />
          </a>)}
      </div>}
      {details.length > 0 && <div className="symbols">
        {details.map(id => <button key={id} onClick={() => select(id)}>
          <SymbolMath tex={parts[id].symbol} />
          {parts[id].name}
          <Icon name="right" size={16} />
        </button>)}
      </div>}
    </div>
  </section>
}

function App() {
  const [{ lesson, active }, setLocation] = useState(locationState)
  const [library, setLibrary] = useState<LibraryMode>()
  const [large, setLarge] = useState(false)
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  const [saved, setSaved] = useState(() => localStorage.getItem('bookmarks')?.split(',').filter(Boolean) ?? [])
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const bookmarked = saved.includes(lesson.id)
  const group = groups.find(g => g.lessons.some(item => item === lesson))!
  const root = parts[lesson.root]
  const { paper } = lesson
  const paperLabel = paper?.label ?? '原論文'
  const url = new URL(`#${lesson.id}/${active}`, location.href).href

  useEffect(() => {
    const update = () => setLocation(locationState())
    const shortcuts = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenu(false)
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setMobileMenu(false)
        setLarge(false)
        setLibrary('search')
      }
    }
    window.addEventListener('hashchange', update)
    window.addEventListener('keydown', shortcuts)
    return () => {
      window.removeEventListener('hashchange', update)
      window.removeEventListener('keydown', shortcuts)
    }
  }, [])

  useEffect(() => { window.scrollTo(0, 0) }, [lesson])

  useEffect(() => {
    document.title = `${lesson.name} · ${parts[active].name} — Math2Code`
  }, [lesson, active])

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  function navigate(item: Lesson, id = item.legend[0]) {
    location.hash = `${item.id}/${id}`
    setLibrary(undefined)
    setMobileMenu(false)
    window.scrollTo(0, 0)
  }

  function select(id: string) {
    location.hash = `${lesson.id}/${id}`
    setLarge(false)
  }

  function toggleBookmark() {
    const next = bookmarked ? saved.filter(id => id !== lesson.id) : [...saved, lesson.id]
    localStorage.setItem('bookmarks', next.join(','))
    setSaved(next)
  }

  const formula = <Formula partId={lesson.root}
    active={active} select={select} lesson={lesson} />
  return <div className="app" data-collapsed={collapsed} data-menu={mobileMenu}>
    {mobileMenu && <button className="backdrop" onClick={() => setMobileMenu(false)} aria-label="メニューを閉じる" />}
    <Sidebar current={lesson} hide={() => mobileMenu ? setMobileMenu(false) : setCollapsed(true)}
      open={view => { setMobileMenu(false); setLibrary(view) }} navigate={navigate} />
    <div className="workspace">
      <header>
        <button className="icon-btn mobile" aria-label="メニューを開く" onClick={() => setMobileMenu(true)}><Icon name="menu" size={21} /></button>
        {collapsed && <button className="icon-btn desktop" aria-label="サイドバーを開く" onClick={() => setCollapsed(false)}><Icon name="panel" size={20} /></button>}
        <div className="crumbs">
          <Icon name="library" size={18} />{group.name}<Icon name="right" size={15} /><b>{lesson.name}</b>
        </div>
        <button className="search-btn" onClick={() => setLibrary('search')} aria-label="数式を検索">
          <Icon name="search" size={18} /><span>数式・キーワードを検索</span>
          <kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
        </button>
        <button className="icon-btn theme" onClick={() => setDark(!dark)} aria-label={dark ? 'ライトモード' : 'ダークモード'}>
          <Icon name={dark ? 'sun' : 'moon'} size={20} />
        </button>
      </header>
      <main>
        <div className="title">
          <h1>{lesson.name}</h1>
          <span>
            {lesson.english}
            {paper && <a className="paper" href={paper.url} target="_blank" rel="noopener noreferrer"
              title={paper.title} aria-label={`${paperLabel}「${paper.title}」を新しいタブで開く`}>
              {paperLabel}<Icon name="arrow" size={14} />
            </a>}
          </span>
          <div className="actions">
            <button className="icon-btn" onClick={toggleBookmark} aria-pressed={bookmarked}
              aria-label={bookmarked ? 'ブックマークを解除' : 'ブックマークに追加'}>
              <Icon name="bookmark" size={19} filled={bookmarked} />
            </button>
            <Copy value={url} label="この項へのリンクをコピー" icon="link" />
          </div>
        </div>
        <section className="hero" aria-label={root.name}>
          <div className="hero-head">
            <button className="hero-name" onClick={() => select(lesson.root)}>
              <Icon name="function" size={21} />{root.name}
            </button>
            <Copy value={root.tex} label="TeXをコピー" text="TeX" />
            <button className="icon-btn" onClick={() => setLarge(true)} aria-label="数式を拡大"><Icon name="expand" size={18} /></button>
          </div>
          {formula}
          <div className="legend">
            {lesson.legend.map((id, index) => <button key={id} data-tone={index} aria-pressed={id === active} onClick={() => select(id)}>
              <i />{parts[id].name}
            </button>)}
          </div>
        </section>
        <div className="panes">
          <Details lesson={lesson} active={active} select={select} />
          <Code lesson={lesson} active={active} select={select} />
        </div>
      </main>
    </div>
    {library && <Library mode={library} saved={saved} navigate={navigate} close={() => setLibrary(undefined)} />}
    {large && <Dialog label={root.name} close={() => setLarge(false)}>
      <div className="enlarged">
        <div className="dialog-head">
          <h2>{root.name}</h2>
          <button className="icon-btn" aria-label="閉じる" onClick={() => setLarge(false)}><Icon name="close" /></button>
        </div>
        {formula}
      </div>
    </Dialog>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)

