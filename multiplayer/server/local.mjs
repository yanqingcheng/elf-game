import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const types = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2' }
const packed = process.env.PACKED === '1'
const root = new URL(packed ? '../dist/public/' : '../../', import.meta.url)

const server = createServer(async (req, res) => {
  let path = new URL(req.url, 'http://localhost').pathname
  if (path === '/' && !packed) return res.writeHead(302, { Location: '/multiplayer/' }).end()
  if (path.endsWith('/')) path += 'index.html'
  if (!(packed && path === '/index.html') && (!/^\/(assets|music|lobby|single-player|shared|multiplayer)\/[\w.-]+(?:\/[\w.-]+)*$/.test(path) ||
      path.includes('..') || !types[extname(path)] || /\/(node_modules|dist|server)\//.test(path))) {
    return res.writeHead(404).end()
  }
  try {
    const body = await readFile(new URL(path.slice(1), root))
    res.writeHead(200, { 'Content-Type': types[extname(path)] }).end(body)
  } catch { res.writeHead(404).end() }
})

const port = Number(process.env.PORT || 8787)
server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'))
