# Play solo

Choose **Practice · no timer** to learn one shipment at your own pace. Follow the highlighted buttons, then choose **Play timed**. **Watch a run** shows two deliveries. Practice and examples leave your best score untouched.

Solo accepts one action from 130 ms early through 165 ms late. The ring turns gold while a tap can register. Steps and pickups animate over 112 ms. WASD also moves the elf. After you see a ticket it stays visible until the sleigh leaves.

Wrap a toy before the sleigh tells you what it wants. A fast delivery earns
another order if there's time to fill it. Both levels work offline after loading.

| Level | Music and board | Progression |
| --- | --- | --- |
| 1 · Tutorial | Short score, 24 seconds, 5 × 6 tiles | The recording route uses seed 1. Replay it or continue after any score. |
| 2 · Full shift | Five-part score, 2 min 20.8 s, 7 × 9 tiles | Four toys, four papers and two alternating arches. Each new shift draws a seed. |

Each level begins with three extra knocks. Best scores are separate per
level in the current tab. Finishing the tutorial also puts Level 2 on the
title screen. For development, [show both levels](http://127.0.0.1:8000/single-player/?level=2).

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1`
and open [Play solo](http://127.0.0.1:8000/single-player/). No install or
music bounce is needed. To publish only the game, run `node single-player/pack.mjs`
with Node 22 and serve the contents of `single-player/dist/` as a static
directory. Keep its subdirectories intact. Rebuild after changing source files.

## Demo route

Try [seed 1](http://127.0.0.1:8000/single-player/?seed=1). Tap as the two
lights meet. Skipping a beat is fine. The arrows step or turn toward a solid
object. The gold square shows where your next action will land.

1. Take the bear, go up twice, turn left at the red roll, wrap, then go up.
2. Wait at the arch. Three faster knocks follow the warning. Read the
   picture ticket when the sleigh lands, then load the bear.
3. Stay nearby for the next order. The ticket stays visible when you walk away.
   For a short recording, stop at the tutorial result. The full shift
   starts only when you press **Level 2**.

The tutorial always starts on seed 1 unless overridden. A `?seed=1`
link also pins the second level. For a multiplayer demo keep the short
beat map. See the [room handoff](../MULTIPLAYER.md) and use the base
fixture to compare single-seat behaviour.

Use the on-screen buttons or arrow keys. Space takes, places, wraps or loads.
U unwraps the gift in hand. F throws onto one of the dotted floor circles.
A throw can clear a pile. Only Load can fill a sleigh.

## Reproduce and check

Run from the repository root with Node 22.

```sh
node --test shared/*.test.mjs music/*.test.mjs single-player/*.test.mjs single-player/rhythm/*.test.mjs
```

| Replay | Rules | Expected outcome on zero-based beats |
| --- | --- | --- |
| [Base fixture](../shared/win.json) | [rules.mjs](../shared/rules.mjs) | London on 20. Use this to compare single-seat room simulation. |
| [Tutorial](../shared/dispatch.json) | [dispatch.mjs](../shared/dispatch.mjs) | London on 20, Oslo on 33, Paris on 45. Score 3 after beat 47. |
| [Full shift](../shared/full.json) | [full.mjs](../shared/full.mjs) | First sleigh on 96, first bell on 98 and tenth bell on the final beat, 319. |

Try a wrong load by wrapping the bear in blue. The sleigh should refuse
the gift and leave it in hand. Unwrap, go down, face left, wrap, go up and
load. Disconnect after the title loads and try Play again. The score resets,
your session best stays and the count restarts. See the
[solo checks](../SPEC.md#solo-release-checks) for the remaining scenarios.

## Short-round trials

- The clock uses 120 then 150 bpm. The approach brightens 150 ms before
  contact. Taps from 130 ms early through 165 ms late count. The lights now stay together
  through the late edge. Neither countdown accepts input.
- The next sleigh takes two beats to arrive. Its route must allow two spare
  beats after walking, turning, picking up, changing paper and loading.
  The search avoids walking through the conveyor outlet, which can refill.
  It can skip a trip for which a shorter route exists.
- The order first appears one orthogonal square from the bay and stays until departure. The next ticket
  uses different paper. Wrapped toys share one silhouette and sound by paper.
- Timing misses clear after 325 ms, blocked actions after 900 ms or until
  the next action. A red cross means a timing miss or a repeated beat. An on-time
  refused load shows a check on the beat and an exclamation mark at the arch.

**Checked in Chromium** with touch emulation and keyboard, including an offline
three-bell tutorial followed by a ten-bell full shift on the real audio clock,
wrong-paper recovery, a muted round, an offline restart,
and compact portrait and landscape layouts. The fresh-player runs used a
paused clock between actions and no sound.

**Still open** on a real phone are speaker sync, tap feel at 150 bpm and
one-thumb reach. Player controls for timing offset and extra beat cues are still to come.
The full workshop fits on one screen. A scrolling warehouse,
minimap and simultaneous active bays are outside this version.
