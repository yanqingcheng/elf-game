# Some Assembly Required

Music for *The Night Before Shipmas*. New arrangements of Tchaikovsky's [Nutcracker Suite, IIb and IIc](https://sibleydigitalscores.lib.rochester.edu/s/sibley-digital-scores/item/430472), from the celesta and violin lines on pp. 48–49 and 55–56. Every sound is synthesised here. No samples, downloads or package install.

[Listen to the short round](short.mp3) · Synthesised orchestra, choir and arcade instruments. Run `node music/bounce.mjs short` from the repository root. Open `music/out/short/mix.wav` to hear all the parts, or sum `backing.wav`, `chimes.wav` and `brass.wav` at unity. All three start together and include the break. The backing carries the tune and the steps. Chimes add the high celesta and arcade runs. Brass brings in the lower orchestra.

Import `roundTiming('short')` from [timing.mjs](timing.mjs) for the beat map, also written as `beats.json`. All offsets are **milliseconds from the first playable beat**. Schedule any opening count-in before zero. Bells approach at 8 s, the three knocks land at 10, 10.4 and 10.8 s, Trepak hits at 11.2 s. Play ends at 24 s. The final 1.2 s lets the instruments ring out.

## Browser

Call from the start gesture with a resumed AudioContext. The optional initial three knocks take 1.5 s. One written quarter spans two steps in Sugar Plum and one step in Trepak.

```js
import { createMusic } from './music/player.mjs'

const music = createMusic(context)
const zero = music.start({ countIn: true }) // first playable downbeat in AudioContext seconds
music.setGifts(view.elf, view.gifts) // call again as the public view changes
// Restart or leave the game
music.stop()
```

Use the public view from the [shared rules](../shared/). Bear and train play different parts. Red and blue parcels use paper alone. Carrying brings a part forward, delivery removes it, nearby gifts add up to a capped gain. The default radius is three squares. Pass a third argument to adjust it. For a fixed audition use `music.setMix({ chimes: 1, brass: 1 })`. All parts run together even at zero gain.

`start({ at, offset })` schedules the first sound at `at` (AudioContext seconds) from `offset` seconds into the score. For example, use `music.timing.shipping.start / 1000` as the offset to jump to the first sleigh. Keep the returned zero for the game clock.
