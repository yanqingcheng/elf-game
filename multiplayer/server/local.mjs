import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { createService } from './socket.mjs'

const types = { '.html':'text/html', '.mjs':'text/javascript', '.css':'text/css', '.webp':'image/webp', '.woff2':'font/woff2' }
const root = new URL('../../', import.meta.url)
const server = createServer(async (req, res) => {
  let path = new URL(req.url, 'http://localhost').pathname
  if (path === '/') return res.writeHead(302, { Location:'/multiplayer/' }).end()
  if (path.endsWith('/')) path += 'index.html'
  if (!/^\/(assets|music|lobby|single-player|shared|multiplayer)\/[\w.-]+(?:\/[\w.-]+)*$/.test(path) ||
      path.includes('..') || !types[extname(path)] || /\/(node_modules|dist|server)\//.test(path)) {
    return res.writeHead(404).end()
  }
  try {
    const body = await readFile(new URL(path.slice(1), root))
    res.writeHead(200, { 'Content-Type': types[extname(path)] }).end(body)
  } catch { res.writeHead(404).end() }
})
const port = Number(process.env.PORT || 8787)
createService({ server }).listen(port, '0.0.0.0', () => console.log('http://localhost:' + port + '/multiplayer/'))
