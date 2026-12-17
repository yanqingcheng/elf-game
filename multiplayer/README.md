# Shipmas co-op

Open [the public co-op game](https://shipmas-coop.yanqingcheng.chatgpt.site/).
Choose **Enter Elf Lodge** and **Join queue**. Walking and changing outfits keep
your place. A shift needs two elves. Eight can start immediately and smaller
crews start after the first elf has waited 3.5 seconds. Up to three rooms share
the warehouse. When all are busy, everyone else can explore the square.
After a shift, the crew returns with its bells and can queue again.

For a two-player recording, choose **Create private room**, copy the invite and
have the second player open it and choose **Join room**. The host starts the
round when both are ready. These rooms share the capacity limit.

- To ship the first gift, elf 1 takes the bear, goes up twice, turns left,
  wraps, goes up, then loads on a shipping beat. Elf 2 keeps that aisle clear.
- To see a collision, both take a gift and go up once. On the next beat elf 1
  goes right and elf 2 goes left. Both stay put. Each gift spills onto its own
  reachable tile. Wrapped gifts keep their paper and their contents stay hidden.

## Run from the repository root

Use Node 22 and a local Redis with TCP, Lua scripts and pub/sub. The browser
connects to the same origin over local HTTP. Use a dedicated test database.

```sh
npm ci --prefix multiplayer
npm test --prefix multiplayer
node multiplayer/pack.mjs
REDIS_URL=redis://127.0.0.1:6379 PACKED=1 npm start --prefix multiplayer
```

Open [localhost](http://localhost:8787/). Omit PACKED to serve the working tree.
Without REDIS_URL the local server supports private practice rooms only.

## Rehearse 100 players

```sh
REDIS_URL=redis://127.0.0.1:6379 node multiplayer/test/audience.mjs
```

The test starts two local WebSocket servers against one Redis namespace, opens
100 independent clients, queues them and runs all 13 shifts. It checks
occupancy, per-beat agreement, gift IDs, relay counts and the return of every
player. Allow about 135 seconds. WS_URL and GAME_ORIGIN select a dedicated
staging service. Keep synthetic clients out of the live audience.

## Release boundary

Serve only the static output in `multiplayer/dist/public` on the co-op Site.
The separate solo Site has its own release. The London WebSocket service at
`wss://shipmas-coop.vercel.app/api/ws` uses the exact public Site origin.
The Vercel project expects `api/`, `vercel.json`, `package.json` and
`package-lock.json` from this directory at the deployment root. Keep
`multiplayer/server/`, `multiplayer/time.mjs`, `shared/{coop,rules,warehouse}.mjs`
and `music/timing.mjs` at their repository-relative paths. Configure REDIS_URL
through the existing Vercel integration. ROOMS and SEATS default to 3 and 8.

[Room rules](../MULTIPLAYER.md) and the [game spec](../SPEC.md) define the
timing, collision and recovery checks. A local rehearsal establishes queue
behaviour. It cannot measure phone latency, hosted throughput or Redis quota.
