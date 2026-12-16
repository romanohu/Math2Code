// Strip only our reference braces. Ordinary TeX groups, including nested ones, stay intact.
export function plainTex(formula: string) {
  const groups: boolean[] = []
  return formula.replace(/@\w+\{|\\[{}]|[{}]/g, token => {
    if (token.startsWith('\\')) return token
    if (token === '}') return groups.pop() ? '' : token
    const marked = token.startsWith('@')
    groups.push(marked)
    return marked ? '' : token
  })
}

export function layout(marked: string) {
  const formula = marked.replaceAll('\\allowbreak', '')
  const compact = marked !== formula
    ? `\\begin{gathered}${marked.replaceAll('\\allowbreak', '\\\\[5pt]')}\\end{gathered}` : undefined
  return { formula, compact, tex: plainTex(formula) }
}
