import { loadCatalog } from './catalog.mjs'

const { groups, parts, examples } = loadCatalog()
if (process.argv.includes('--examples')) {
  console.log(JSON.stringify(examples))
} else {
  const count = groups.reduce((sum, group) => sum + group.lessons.length, 0)
  console.log(`${count} ページ，${Object.keys(parts).length} 項目，${Object.keys(examples).length} 組の実装例を確認しました．`)
}

