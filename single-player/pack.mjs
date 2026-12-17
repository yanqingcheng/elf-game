// Build an independent static folder. No lobby, server, test fixtures or audio bounces.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { soloFiles } from './files.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = join(root, 'single-player/dist')

for (const file of soloFiles) {
  const target = join(dist, file)
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(join(root, file), target)
}
const html = readFileSync(join(root, 'single-player/index.html'), 'utf8')
writeFileSync(join(dist, 'index.html'), html.replace('<head>', '<head>\n  <base href="./single-player/">'))
