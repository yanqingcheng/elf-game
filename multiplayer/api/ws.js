import { createServer } from 'node:http'

const body = 'Thank you for Codex Shipmas! The multiplayer backend has retired — please enjoy the single-player game.'

export default createServer((_, res) => {
  res.writeHead(410, { 'Content-Type': 'text/plain; charset=utf-8' }).end(body)
})
