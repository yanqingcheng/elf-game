// Build an independent static folder. No lobby, server, test fixtures or audio bounces.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = join(root, 'single-player/dist')
const files = [
  'assets/fonts/nunito.woff2', 'assets/fonts/OFL.txt',
  ...['village', 'title', 'elf', 'poses', 'stations', 'sprites', 'workshop'].map(name => 'assets/' + name + '.webp'),
  'single-player/style.css',
  ...['main', 'guidance', 'round', 'practice', 'board', 'rhythm/index', 'rhythm/timeline'].map(name => 'single-player/' + name + '.mjs'),
  ...['rules', 'warehouse', 'dispatch', 'full'].map(name => 'shared/' + name + '.mjs'),
  ...['ensemble', 'full', 'kit', 'orchestra', 'phrases', 'player', 'render', 'score', 'timing', 'variations', 'wave']
    .map(name => 'music/' + name + '.mjs'),
]

for (const file of files) {
  const target = join(dist, file)
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(join(root, file), target)
}
const html = readFileSync(join(root, 'single-player/index.html'), 'utf8')
writeFileSync(join(dist, 'index.html'), html.replace('<head>', '<head>\n  <base href="./single-player/">'))
