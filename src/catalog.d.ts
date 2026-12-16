declare module 'virtual:catalog' {
  const catalog: import('./model').Catalog
  export default catalog
}

declare module 'virtual:catalog/expansions' {
  const expansions: Record<string, string[]>
  export default expansions
}

