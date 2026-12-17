# The Night Before Shipmas · Offline Solo Edition

Thank you for Codex Shipmas! The live multiplayer backend (`wss://shipmas-coop.vercel.app/api/ws`
and Redis) has been retired now that the event has wrapped up.

The full game — title screen, walkable **Elf Lodge** (with the Shipmas thank-you sign,
Mrs Claus’s wardrobe, tree bell, toy train, and snow chimes), and both solo workshop levels —
now runs completely locally in the browser with no server or network calls.
Bells and outfits earned during the live event are automatically migrated from browser storage.

Old `#room` invite links gracefully open the solo title screen, and `api/ws.js` returns
`410 Gone` without connecting to Redis.

## Build and run locally

No Redis or backend process is required. From the repository root with Node 22:

```sh
node multiplayer/pack.mjs
PACKED=1 npm start --prefix multiplayer
```

Open [http://127.0.0.1:8787/](http://127.0.0.1:8787/). Omit `PACKED=1` to serve the working tree directly.

Serve the contents of `multiplayer/dist/public/` on any static host (such as the public GPT Site).
