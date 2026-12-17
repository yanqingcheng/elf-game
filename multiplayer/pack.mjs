import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { soloFiles } from '../single-player/files.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = process.argv[2] ?? join(root, 'multiplayer/dist/public')
const write = (file, data) => {
  const out = join(dist,file)
  mkdirSync(dirname(out),{ recursive:true })
  writeFileSync(out,data)
}
for (const path of [...soloFiles, 'single-player/index.html']) {
  write(path, readFileSync(join(root, path)))
}
for (const file of readdirSync(join(root,'multiplayer/client'))) {
  write('multiplayer/client/'+file,readFileSync(join(root,'multiplayer/client',file)))
}
write('multiplayer/time.mjs',readFileSync(join(root,'multiplayer/time.mjs')))
const html = readFileSync(join(root,'multiplayer/index.html'),'utf8')
write('index.html',html.replace('<head>','<head>\n  <base href="./multiplayer/">'))

cpSync(join(root,'lobby'),join(dist,'lobby'),{recursive:true,filter:p=>!p.endsWith('.md') && !p.endsWith('.test.mjs')})
