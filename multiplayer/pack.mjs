import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = process.argv[2] ?? join(root, 'multiplayer/dist/public')
const write = (file, data) => {
  const out = join(dist,file)
  mkdirSync(dirname(out),{ recursive:true })
  writeFileSync(out,data)
}
// Keep the demo on the tested short score and board while level two is in flight.
const revision = '46605f1'
const paths = execFileSync('git',['ls-tree','--name-only','-r',revision,'assets','single-player','shared','music'],{ cwd:root,encoding:'utf8' })
for (const path of paths.trim().split('\n')) {
  if (!/\.(mjs|woff2|webp|html|css|txt)$/.test(path) || path.includes('.test.') || path.endsWith('pack.mjs')) continue
  write(path,execFileSync('git',['show',revision+':'+path],{cwd:root}))
}
for (const file of readdirSync(join(root,'multiplayer/client'))) {
  write('multiplayer/client/'+file,readFileSync(join(root,'multiplayer/client',file)))
}
write('multiplayer/time.mjs',readFileSync(join(root,'multiplayer/time.mjs')))
const html = readFileSync(join(root,'multiplayer/index.html'),'utf8')
write('index.html',html.replace('<head>','<head>\n  <base href="./multiplayer/">'))

cpSync(join(root,'lobby'),join(dist,'lobby'),{recursive:true,filter:p=>!p.endsWith('.md') && !p.endsWith('.test.mjs')})
