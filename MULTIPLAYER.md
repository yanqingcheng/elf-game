# Workstation steer · two-player co-op

17 December 2026 · The Crunch Time Before Christmas

Build behind an optional co-op entry point. Keep solo independent and playable throughout. See [the game spec](SPEC.md#multiplayer-sld--gpt-sites) for the shared rules. Leave Sites publication to Qing’s launch step.

## What to build first

1. **Two active elves per private invite.** One host and one guest. Skip matchmaking, spectators, queues and extra seats. Reject a third active socket, including a duplicate guest tab. Reserve a disconnected seat briefly for its token. If joining fails, offer retry and solo. Avoid making solo wait on any network call.
2. **Serve the game from GPT Sites.** Connect the browser directly to the London WebSocket service. [Elf Relay](https://elf-relay.yanqingcheng.chatgpt.site/) successfully used `wss://elf-latency-spike.vercel.app/api/ws`. [Spike source PR](https://github.com/yanqingcheng/elf-latency-spike/pull/1) is a starting point. The deployed version has additional telemetry and origin changes. The spike only relays test steps and arbitrates synthetic claims. It cannot run warehouse rules unchanged.
3. **Production configuration matters.** Allow the exact final game origin on the server. The spike currently allows the test Site and diagnostics domain. Vercel login on all deployments broke anonymous upgrades. Standard Protection fixed that while keeping previews protected. Verify signed out from the actual game URL. Require WS, paired status and a real peer step before declaring success. Avoid silent polling fallback for gameplay.
4. **Use the shared pure beat reducer.** Both phones unlock audio, exchange timed pings and schedule the same future start and beat table locally. Judge against the device timeline. Predict local movement immediately, relay the peer’s accepted move promptly, then reconcile contested actions. Accept only one intent per authenticated seat, run and beat. The spike resolves when both submit or at beat +160 ms. Silence means idle. Test simultaneous claims, swaps, both dropping gifts on collision, recovery and replay agreement. Keep wrapped identities out of the display model.
5. **Instrument the actual game.** Surface audio running/suspended and an audible test click, transport, peer present, RTT, clock uncertainty, late/rejected counts, tap-to-frame and beat-to-remote-frame. Distinguish misses from intentional silence. The 125 ms visual warning is independent of input tolerance. Do not delay local animation.

## Room capacity and launch gate

**One pair demonstrated. Concurrent room limit unknown.** One room consumes two persistent sockets. At 120 bpm two active elves send up to four action messages per second per room, plus heartbeats, acknowledgements, broadcasts and decisions. Ten rooms would mean 20 sockets and up to 40 incoming actions/s. This is workload arithmetic, not a measured capacity.

The deployed spike uses process memory without Redis. Independent rooms can coexist, but even a single pair can split across instances. A process-local counter cannot enforce a global room cap. The 300 s function duration includes lobby wait. Room keys expire after 15 minutes. Neither guarantees continuity. Reconnect and restore a snapshot or clearly end the session. For public concurrency use a shared room authority with atomic per-beat commits, snapshot recovery and cross-instance fan-out. The spike’s optional Redis path needs verification.

**Before opening more rooms**, exercise 1, 2, 5 then 10 simultaneous isolated pairs on a staging service. Use separate clients, stagger joins, send distinct directions, skip beats, contend, reset and reconnect. Check for failed joins, crossed rooms, divergent replay hashes, duplicate gifts and lost actions. Run through a connection expiry. Measure p95 per room and tempo with real foreground devices alongside the synthetic clients. Target beat-to-remote-frame ≤150 ms at 100 bpm and ≤125 ms at 120. Treat the largest repeatably passing batch as evidence for a conservative cap. If time runs out, keep public play solo and co-op an invite-only experiment. One demo pair at a time is an operating recommendation, not an enforced limit.

## Evidence from the phone run

One observer, London WebSocket, 12 local steps and 15 remote steps. All recorded rows accepted. Off-window attempts were omitted. The player followed visuals because they heard no audio. Musical sync and collision feel remain open.

| bpm | remote samples | median beat → remote frame | within quarter beat | worst | local tap → frame worst |
| --- | ---: | ---: | ---: | ---: | ---: |
| 100 | 6 | 74.5 ms | 5/6 | 172 ms | 23 ms |
| 120 | 9 | 76 ms | 5/9 | 203 ms | 25 ms |

At these sample sizes nearest-rank p95 equals the maximum. Neither phase met the tail target. The polling comparison in two browser tabs measured 664 and 514 ms p95 respectively. Prioritise the direct socket path. No production capacity claim follows from this test.
