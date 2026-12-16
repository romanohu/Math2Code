const paths = {
  arrow: 'M6 18 18 6M7 6h11v11',
  panel: 'M5 3.5h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2ZM9 4v16',
  menu: 'M3 5.5h18M3 12h18M3 18.5h18',
  grid: 'M3 3.5h7v7H3zM14 3.5h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  right: 'm9 6 6 6-6 6',
  down: 'm6 9 6 6 6-6',
  close: 'M6 6l12 12M6 18 18 6',
  moon: 'M20.8 13.6A9 9 0 0 1 10.4 3.2a9 9 0 1 0 10.4 10.4Z',
  sun: 'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  link: 'M9.6 14.4a5 5 0 0 0 7.1 0l3.4-3.4a5 5 0 0 0-7.1-7.1l-2 2m3.4 3.7a5 5 0 0 0-7.1 0L3.9 13a5 5 0 0 0 7.1 7.1l2-2',
  copy: 'M10 8.5h9a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-8.5a2 2 0 0 1 2-2ZM15.5 5V4.5A1.5 1.5 0 0 0 14 3H4.5A1.5 1.5 0 0 0 3 4.5V14A1.5 1.5 0 0 0 4.5 15.5H5',
  check: 'm4 12 5 5L20 6',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  unfold: 'm7 7-5 5 5 5m10-10 5 5-5 5M2 12h7m6 0h7M12 4v16',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5m-3.5-13-4 16',
  split: 'M4 7.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 1 0 0 4.8ZM4 7.5V16a2 2 0 0 0 2 2h7M4 9a2 2 0 0 0 2 2h7m0-2.5h7v5h-7zM13 16h7v5h-7z',
  function: 'M3 19c1.7 2 4 1.1 4.5-1.5l2-11C10 4 12 3 14 4M4 11h9M14 14l6 6m0-6-6 6',
  enter: 'M20 5v8H5m5-5-5 5 5 5',
}

export type IconName = keyof typeof paths

export function Icon({ name, size = 18 }: { name: IconName, size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
}

export function PythonIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#60b4fa" fillRule="evenodd" d="M12 1Q6 1 6 4v3h6v1H4Q1 8 1 13q0 5 3 5h1v-3q0-4 4-4h6q3 0 3-3V4q0-3-6-3ZM9 3a1 1 0 1 0 0 2 1 1 0 1 0 0-2Z"/>
    <path fill="#ffdb61" fillRule="evenodd" transform="rotate(180 12 12)" d="M12 1Q6 1 6 4v3h6v1H4Q1 8 1 13q0 5 3 5h1v-3q0-4 4-4h6q3 0 3-3V4q0-3-6-3ZM9 3a1 1 0 1 0 0 2 1 1 0 1 0 0-2Z"/>
  </svg>
}

