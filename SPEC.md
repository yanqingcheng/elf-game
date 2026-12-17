# The Night Before Shipmas

*The elves are rushing to ship, very literally!*

Complete game spec · 17 December 2026 · Portrait-first browser game · Solo and co-op

**Tonight · 19:10–20:40 London.** Start [strand A](#build-order) immediately. Use the [solo prompt](#copy-ready-work-prompts) and [solo release checks](#solo-release-checks). Multiplayer runs in parallel and must never block solo.

**Launch on GPT Sites.** Use the full game title on the title screen and in the browser tab. The playable game must launch on GPT Sites. External backend hosting is allowed. Use the GPT Sites play URL in the tweet.

One round, two movements. While Sugar Plum Fairy plays, the elves organise gifts and take bets on what to wrap. The music stops. “THE SLEIGHS ARE COMING.” Three beats at the new tempo, then the Russian Dance starts and the first sleigh appears. The factory keeps running. You remember wrapping two teddy bears in red. Which of those identical red bundles did the other elf just pick up?

The fun is deciding how much to prepare before you know what anyone wants. A wrapped parcel saves you a trip if you guessed correctly. If you forget what is inside, opening it costs you that preparation. Your piles reshape the paths through the warehouse and the music you hear.

**Everything is rescuable.** Mistakes cost beats, walking and coordination. Until the round ends, every undelivered gift must remain recoverable. Keep a route to recovery even when the warehouse is packed. A timer can still beat you.

Design decisions are described below. Release boundaries, beat counts, timings, edge cases and scoring are implementation proposals for playtesting. Items marked *trial* are starting points. The final section preserves Qing’s recovered words, including earlier ideas that changed during the discussion.

## Launch plan · 90 minutes from kickoff

**Finish line** — a visitor following the tweet opens the playable game on GPT Sites, enables sound with one tap, completes a round and plays again. Have a short gameplay trailer and the tweet ready by minute 90. Post after the live URL passes a signed-out check.

The schedule and cut line below are proposals. Preserve the full design for the agents taking on parallel work.

| Minutes | Playable build | Parallel work if available |
|---|---|---|
| 0–10 | Get a board and moving elf onto a GPT Sites preview. Confirm a phone loads it and can start audio. | Agree the shared beat interface. Start the two music excerpts and sprite sheet. Prepare the trailer capture layout. |
| 10–35 | Complete the small solo round. Verify pickup, wrapping, reveal, delivery, one bell and restart. Save the winning input sequence. | Exercise two clients against the same fixture. Test connections from the actual GPT Sites origin. |
| 35–55 | Make the two phases legible. Add hidden contents, unwrapping, the countdown and playful spatial layers. Test with a newcomer. | Integrate co-op only if a real pair can join, play and restart. Rehearse a reproducible comic mishap and recovery. |
| 55–70 | Keep a working deployment. Cut anything that blocks play. Capture the best round with sound, including a successful shipment. | Cut the trailer from that build. Check the framing on a phone. |
| 70–80 | Publish the launch build on GPT Sites. Check in a fresh signed-out browser and from a second phone. | Export the trailer, watch it once muted and once with sound, and prepare the tweet. |
| 80–90 | Reserve for broken links, audio unlock, touch controls, access issues and rollback. Keep the last verified build. | Insert the verified GPT Sites URL, check the video upload preview and leave the tweet ready to post. |

**Cut line** — protect the beat, the wrapping gamble, the sleigh reveal and at least one satisfying shipment. A compact solo board is the fallback. If co-op is unreliable at minute 55, hide its entry point and show solo footage. Cut spectators, cosmetics, the walkable lobby and extra layouts before cutting the complete round. The co-op exit tests below apply when shipping co-op.

**Hosting** — GPT Sites serves the game. The multiplayer SLD below covers both room transports and the solo fallback.


### Twitter trailer · proposed 18-second cut

Use a winning replay or record directly from the launch build. Capture a clean portrait view with in-game sound, no browser chrome or debug overlays. Match the game’s type and colours. Make the opening readable on mute. Keep the actual beat speed and cut on musical accents.

| Time | Picture and sound | On-screen words |
|---|---|---|
| 0–3 s | Open mid-action. An elf unwraps the wrong toy beside a waiting sleigh. | “we have a shipping problem.” |
| 3–7 s | Cut back to the stocking groove. Two different toys become identical parcels. | “seemed like a good idea at the time.” |
| 7–10 s | Bells, the in-game warning and three quick count-in pulses. | “THE SLEIGHS ARE COMING” |
| 10–15 s | Trepak. Race to the bench, wrap correctly and load the final gift. Let the sleigh leave and the bell ring. | Let the game show the result. |
| 15–18 s | Hold the title over the departing sleigh. | “The Night Before Shipmas” · “Play on GPT Sites” |

*Export trial* — 1080 × 1920 portrait MP4, H.264 video and AAC audio. Keep a clean recording in reserve. If editing time evaporates, use one uninterrupted shipping run with the title over the final seconds. Show only mechanics that work in the launch build.

**Draft tweet**

> the elves are rushing to ship. very literally.
>
> i made a christmas rhythm game where you wrap presents before you know what anyone wants.
>
> The Night Before Shipmas 🎁
>
> [verified GPT Sites play URL]

## Build order

### Release 1 · one sleigh from start to finish

Agree one interface before splitting the work. One beat takes a board state, a beat index and a list of player intents. It returns the new state and events. All rules live in this function. Give it a seed for supply, orders and tie breaks. Record a replay as the seed plus accepted intents by beat. A local caller and a hosted room must reach the same state from the same replay.

#### Strand A · complete single-player game

Build a complete solo round in the browser. Once assets load, the player can finish and restart without a network connection, lobby or second elf. Use the same rules as co-op.

**One complete delivery.** Start with a small board, one elf, one conveyor, two toys, two central paper stations, one bay and one order. Use a sparse backing and two synchronised parts. Include movement, pickup, placement, wrapping, unwrapping, the phase change, a correct delivery, the score and restart. Use the short schedule below. Save a replay that wins one point.

#### Strand B · multiplayer mechanics

Start with two moving elves against a tiny shared fixture while A develops the solo game. Own the hosted room, invitations, common beat clock, input delivery, remote animation and reconciliation. Get the two devices into a round, then test random reversals, skipped beats, simultaneous pickups, and collisions. Verify an offbeat tap produces no movement on either screen. Send movement promptly without waiting for the other elf to act. Resolve conflicts once in the room. Show a local response immediately and reconcile rejected predictions visibly. Never invent a remote step.

**Integration gate** — Replace the fixture with A’s game. Run a solo replay on the server, compare every beat and test handoff between two phones. Keep solo playable if networking fails. If a third person joins, start music against the agreed beat maps.

**Exit test** — Open one hosted link on two phones. A stocks a gift. B spots it, picks it up and loads it into the correct bay. Both see the same score, finish the song excerpt and can play again without a refresh. Swap roles. Keep this build deployable.

Parallel work can start once the tile definitions, action names, beat schedule and asset identifiers agree. Music can work against a stationary elf and movable sound sources. Art can use a frozen board. Level design can use a headless replay. Keep a runnable build at each step.

### Release 2 · make organising matter

**Make preparation consequential.** Add ambiguous silhouettes, continued supply, several bays, repeated orders, throwing, blocked passages, recoverability checks and a larger irregular layout with a following camera and minimap. Play a full round on a phone.

**Finish the demo.** Fit the two arrangements, sounds, animated elves and parcels, count-in, readable orders, scoring and best score. Tune distances and demand with a first-time player. Keep the short round accessible for testing.

**Exit test** — A new pair can complete a whole two-part round, enjoy how the arrangement changes as they move, improvise around a blocked aisle and understand why their stocking choices mattered. This is the preferred co-op demo if it passes the launch checks.

**Parallel after R1 contracts settle** — Full track and spatial mix, warehouse design and minimap, supply and order balancing, throw animation and sprite work. Integrate the fastest musical section early. Test the longest walk in beats before enlarging the map.

### Release 3 · let the room take turns

**Exit test** — Fill the warehouse to its configured cap. A newcomer can wander, opt into the queue and enter the next available round. Previous players return to the lobby. Someone who never queued stays there. A disconnected player cannot monopolise a slot.

- Separate walkable lobby with its own dynamic music. Players can mill around, interact with decorations or explicitly queue. Let active players keep their place while they wander or change outfits. Show queue status and next start. Target three concurrent rooms with up to eight active elves each. Validate under load. Freeze each roster for the round. Prioritise the demo team for access during the presentation. Proposed implementation — explicit demo-only reserved slots, otherwise FIFO. Release unused reservations at start.
- Carry results back to the lobby. Add achievement-based sprite and outfit unlocks. Give Mrs Claus a singing shop and let players change outfits there. If there is capacity, make her voice come forward as you approach.
- Optional delayed warehouse view from outside, with music. Keep spectators off the latency-sensitive active path. The demo can omit this entirely. Rotate layouts only after one is balanced.

**Parallel** — Lobby art, vocal track, decorations and wardrobe can start against fake results. Queue admission and reset belong with the room owner. If time collapses, keep a plain queue and reliable restart. Cut live spectating, extra maps and cosmetics first.

## One timed round

| Moment | What the player sees and hears | What changes |
|---|---|---|
| Ready | One clear start gesture enables sound. Show the pulse and controls. | Load local assets and initialise the seed, board, elf and score. Count in before accepting play. |
| Stocking | An original arrangement of Dance of the Sugar Plum Fairy. Gifts arrive from the factory. | Sort freely, build piles and pre-wrap guesses. Keep sleighs, orders and future colour assignments hidden. |
| Breather | Music resolves. Bells approach. Show **THE SLEIGHS ARE COMING**. A passing sleigh shadow is optional. | Freeze movement, supply and game time. Preserve every gift, held parcel, queue, position and paper colour. |
| Count-in | Three visible and audible pulses, **3 · 2 · 1**, at the new tempo. | Keep the board frozen. Discard countdown input. |
| Shipping | Russian Dance (Trepak). The first sleigh arrives on the downbeat. Approach it to see its request. | The factory continues. Further sleighs arrive during play. Collect, wrap, correct mistakes and load requests. |
| Finish | Musical ending, final score, best score and play again. | Resolve the last beat once. Clear held inputs, timers, sounds, orders and old board state on restart. |

One level with two fixed tempos. No continuous acceleration. Rearrange, repeat or cut the themes to fit play. Never exceed 160 bpm.

**Music direction, 17 December** · The elf steps at 120 bpm in Sugar Plum and 150 bpm in Trepak. Each written quarter note spans two steps in Sugar Plum and one in Trepak. The earlier 100 → 120 pair remains available for the latency experiment.

- *Short round* · 16 stocking beats (8 s), two seconds of warning, three count-in beats (1.2 s), 32 shipping beats (12.8 s). The first sleigh lands at 11.2 s and play ends at 24 s, measured from the first stocking downbeat.
- *Full trial* · 96 stocking beats (48 s) and 224 shipping beats (89.6 s). With the same warning and count-in, shipping starts at 51.2 s and play ends at 2 min 20.8 s. Adjust phrase lengths and order density after playing.

## Controls and rhythm

| Input | One action on a beat |
|---|---|
| Four thumb-reachable directions or arrow keys | Face that direction and attempt one orthogonal step. A blocked step still turns the elf. |
| Take/place · Space (trial) | Empty-handed, take the gift in front. Carrying, act on the highlighted square using the rules below. |
| Throw · F (trial) | Throw the held object towards the previewed zone. |
| Tap the carried parcel · U (trial) | Unwrap it in hand anywhere. The contextual target appears only for wrapped gifts. |

Aim for one-thumb play on phones. Use six permanent buttons. No chords, holds, repeated key events, double taps, swipes or separate aiming mode. Highlight the square in front of the elf before the next action. One accepted action per beat. Picking up a gift costs a beat of its own, even when the elf is already facing it. Idling is allowed. A rhythm miss has no world effect or additional score penalty. Give distinct feedback for early, late, blocked and successful actions.

*Facing trial* — walk and turn as above. To place on an empty tile walk towards it and stop one tile short. If already alongside and facing elsewhere, reposition. Test this exact case before committing to the control scheme. Never silently step on take/place.

Schedule music locally against an audio clock. Drive the visual pulse from the estimated audible output time. Judge the original touch or key event timestamp against the nearest playable beat. Show an approaching cue that brightens 125 ms before contact, then lands on the audible beat. Begin local movement immediately on a successful tap. The choice of 125 ms for a visual cue is a trial inspired by the video timing reference. The cue is separate from the allowed tap error.

*Timing trial* — accept taps within ±90 ms at 100 and 120 bpm. Allow testing a late edge of +125 ms. Compare 0, 85 and 125 ms visual leads. Offer an audible click and flash with a per-device adjustment. Retain usable visual rhythm cues when muted. Do not allow an input during the breather or count-in to leak into shipping.

## Gift rules

Each gift has one permanent identity, a true toy type, a silhouette, optional wrapping paper and one current location. Carry one overhead. A floor gift occupies a whole square and blocks walking. No pushing or stacking on one tile. Piles are groups of adjacent tiles.

| Square ahead while carrying | Take/place result |
|---|---|
| Free accessible floor | Set down the held gift, preserving any paper. |
| Paper station, bare gift | Wrap in that station’s colour. Keep the parcel in hand. |
| Paper station, already wrapped | Keep the parcel. Prompt the player to unwrap first. |
| Active bay, matching toy and paper | Load the gift once and reduce the remaining quantity. Score only when the sleigh is full. |
| Wrong toy, wrong paper, bare gift or inactive bay | Refuse the load. Keep the gift and its paper. Give a generic rejection without exposing the contents. |
| Wall, occupied or invalid tile | No transfer. Show the obstruction. |

**Wrapping is a bet.** Place wrapping stations down the middle, each with its own colour and pattern. Allow wrapping before orders arrive. Different active sleighs require different paper. At the sleigh show requested toy, quantity, paper and destination together. Never guarantee that a pre-wrapped choice will be needed.

**Only the shape survives.** Paper colour and its redundant accessibility pattern remain visible. Remove toy-specific details on the floor, overhead, during a throw, in the target highlight, on the unwrap control, in tooltips and accessible names. Keep at least two toys with the same silhouette. A wrapped train and a wrapped toy piano might both be long boxes. A request can show a train. Nothing should point out which box holds one.

**Unwrap anywhere.** Spend one beat to remove the paper from the carried parcel. The same toy stays in hand, now fully visible. To wrap again go back to a paper station, even to replace the same colour. There is no free peek.

**Throw.** Show a rough circular landing zone ahead. Choose a legal free tile roughly 5–10 squares away using seeded randomness. Keep the exact tile a surprise. Complete the flight in one beat, preserving identity and paper. A throw may clear piles. *Trial* — solid walls stop throws. Exclude bays, stations, inaccessible pockets and occupied tiles. With no safe candidate, keep the gift in hand.

**Recovery.** Allow inconvenient blockages. Check that the elf can clear them using legal pickups, placements or throws. Queue supply upstream if releasing it would trap the player with full hands and nowhere to put the held gift. Reject an unsafe landing or placement before consuming the held item. Test the corners, narrow aisles, bench approaches and conveyor exits.

### Shared pickups and collisions

- If two elves reach for the same toy on the same beat, animate both reaching. Only one takes it. The other recovers without penalty. Never duplicate or lose a toy. For early integration only, elves may overlap.

- **Collision rule.** When two elves run into one another, both drop whatever they carry. Proposed resolution — treat a shared destination, a head-on swap and walking into a stationary elf as bumps. A clean follow into a vacated square is fine. Resolve a bump once, keep both at their origins, spill parcels to distinct nearest free floor tiles, preserve wrapping and make them block movement. If no free space exists retain the overflow in hand. Test near a full bench. Avoid losing, duplicating or automatically loading parcels.
- **Acceptance test.** Pre-wrap two gifts sharing a silhouette in the same colour. Swap them between elves and collide. Neither player should learn their contents from the interface while wrapped. Unwrap one away from a station. Verify both players see the same exposed gift, remote wrapping fails, and returning to the right station makes it deliverable again. Check a wrong delivery keeps the parcel, a correct final gift scores exactly once, and both devices agree on the spill locations.

- **Recovery test.** Block an aisle, fill the tiles around a station, throw into a corner and disconnect a carrying player. Verify each parcel can still be retrieved, unwrapped, wrapped and shipped. If a spill, throw or disconnect would strand a gift, use a reachable fallback. Never silently delete a gift or require a restart to clear a jam.

## Warehouse, orders and balance

- The final warehouse is huge, irregular and only partly visible. Follow the elf. Adapt the viewport to the device and keep tiles legible. Include awkward corners and corridors. The minimap shows the floor plan, all elves, conveyor mouths and bays. Never show gifts on it.
- Give each central station several approach routes. Leave room to sort by toy, paper or destination. Let the player invent their system. Distinguish factory, benches and bays from across the screen.
- *Trial* — one authored layout, seeded supply and a schedule of arrival beats. Queue gifts at blocked outlets, then release in order as space opens. Give each sleigh a countdown. Never require the same unit of supply for two simultaneous demands.
- Budget for a single pair of hands. Count steps from supply to station to bay plus pickup, wrapping and loading. Include a margin for mistakes. Check that the first order can be fulfilled without a lucky guess. Limit late requests to things still feasible in the remaining beats.
- Show remaining time, phase, score, carrying state and sleigh markers without obscuring the route ahead. *Trial* — keep a session best per layout and difficulty. No streak tax for misses, failed deliveries or mistakes.

- Scale supply and quantities to the active player count at round start. Test with one elf, two elves and a full room. As a stretch goal, adjust the playable area to the starting headcount. Request gifts from existing or scheduled stock. Keep demands feasible for one player in solo.

### Finding and filling a sleigh

- Approach a sleigh to see its shopping list, quantities and paper. The first shipping downbeat announces its arrival. An offscreen alert gives direction and urgency without revealing what it wants.
- Put an arrow with an exclamation mark at the screen edge for each off-camera sleigh. A number inside counts down the time left. A ring around it shows the proportion loaded, red when empty and green as it fills. Keep the fill length visible independently of colour.
- Score once for each filled sleigh that leaves. One parcel advances the ring. It scores only if it completes the sleigh. In solo the elf earns the whole score. In co-op everyone shares it. A jingle bell per completed sleigh is an idea to try.
- **Open decisions.** Seconds or beats for the countdown, how close the elf must be, whether a visited order stays visible, and what happens to partial loads at timeout. Trial defaults — count beats, show the list from an adjacent tile, hide it on leaving and return any partial load to recoverable floor positions or the factory queue at expiry. Award no partial point.
- **Check** — spawn an offscreen sleigh requesting two gifts. Follow its arrow and inspect the order up close. Load one gift. Walk away and confirm the countdown has fallen, the ring is half full and the score is unchanged. Return, load the second gift and check one departure and one point. Test timeout separately.

- **Scoring.** Fully cooperative. Keep a team high score. Missing the beat costs the opportunity to act. No additional points or streak punishment for misses or contested grabs. Proposed first comparison — best score per active headcount and layout for this session.

## Art and audio

Festive North Pole factory, animated elf, distinct toy silhouettes, oversized readable parcels overhead, patterned wrapping rolls, moving belts and unmistakable sleigh bays. Use a compact portrait HUD and leave the elf’s feet and target square visible. Give movement a clear onset on input. Keep pickup, wrapping, unwrapping, rejection and successful loading visually distinct, even with sound off.

Astra can freely rearrange both themes. Aim for a maximalist modern game arrangement assembled from a sparse global pulse and synchronised instrumental layers contributed by gifts. Use a common instrumental palette across the two themes. Each movement has its own aligned stems, beat map, duration and phase ending.

- Mix by distance from the elf. Moving, carrying, throwing and delivering a toy changes the mix. Sum nearby contributions per part with smoothing and a cap. Parts stay in phase at zero gain.
- Music is for pleasure. Finding and identifying gifts by ear is never required. Wrapped gifts that look alike must sound alike. Do not leak their true identities through instrument changes.
- Test an empty aisle, one carried gift and a dense pile on a mono phone speaker. Preserve the beat under bells and effects. Use locally synthesised or placeholder parts until the arrangements are ready.

- A carried gift stays close to the listener. Loading it removes its contribution. Two elves in different aisles hear different mixes of the same musical moment.

## Shared game rules and multiplayer architecture

Keep rules separate from rendering, sound, clocks and transport. Solo calls the rules directly in the browser. The networked room can call the same code with additional actors. Agree equivalent names if another interface already exists.

- Round definition — version, seed, tiles, starting positions, stations, bays, supply and order schedules, beat times and asset IDs.
- Intent — round ID, actor ID, beat index, action, optional direction and sequence number. Silence means idle.
- Beat function — `step(state, beatIndex, intents) → { state, events }`. No reads of system time, browser APIs or unseeded randomness. Advance empty beats too. Use deterministic movement, interactions and supply updates. Spawn the first sleigh on the first shipping downbeat. Gate its request by proximity.
- State — phase, beat, actors, facing, held gift IDs, gift locations and paper, queued supply, orders, score and random generator state. Keep future orders and wrapped identities out of the display model.
- Events — movement, blocked action, pickup, placement, wrap, unwrap, flight, refused load, accepted load and phase change. Let the UI animate events without changing game state.
- Record the seed, rules version and accepted intents. Compare the local and room replay after every beat. Leave other-player collisions, drops and disputed claims to the multiplayer integration. Never require a second actor for a solo objective.

### Multiplayer SLD · GPT Sites

**Decision for launch** — deploy the playable client to GPT Sites. Solo owns the critical path and works with the network adapter disabled. Target **8 players per room × 3 concurrent rooms**. Start below capacity. Use two players for the first replay check, then test four, eight and three full rooms. See [the workstation steer](MULTIPLAYER.md) for admission, collisions and load tests. Keep the lobby, spectators, persistence and trailer capture off the beat path.

| Component | Owns | Failure behaviour |
| --- | --- | --- |
| Sites browser client | Touch and keyboard, audio output, pulse, local predictions, animations, metrics | Keep solo playable. On losing a room, freeze contested actions and offer reconnect. |
| London Vercel WebSocket service | Seat validation, clock exchanges, intent relay, beat deadlines | Reconnect with seat token and last confirmed beat. The requested 300 s connection lifetime includes time spent waiting. |
| Shared Redis store, proposed for co-op | Expiring room, seats, current run, accepted actions, canonical snapshot and results | Subscribe for updates, recover missed events by sequence from stored state. Retire the room on irrecoverable loss. |
| Sites Worker and D1 test route | Shared invite, run and per-seat moves, read by HTTP polling | Separate benchmark for join reliability and motion delay. No contested pickup resolution on this route. |

**Two-phone experiment** — [Elf Relay](https://elf-relay.yanqingcheng.chatgpt.site/) opens a direct connection from the browser to `wss://elf-latency-spike.vercel.app/api/ws`. Only the deployed test origin is allowed in production. Add the actual game origin explicitly before launch. The spike has no Redis configured. Both sockets must reach the same live instance. A failed join counts against availability. Never average it into a latency number. [Sites polling](https://elf-relay.yanqingcheng.chatgpt.site/?relay=sites) is a separate shared-room test. The host can switch routes by creating a new room. Use the generated invite so both devices use the same route.

**Room lifecycle and messages**

1. The spike has two seat tokens and a 15-minute room lifetime. For eight elves issue a separate private token to each admitted seat. Share only the room invite. Bind the socket to the validated seat. Keep storage credentials on the server. Enforce message size, rate, action and room limits before broader release.
2. Unlock audio on each device. Exchange 12 pings. Use the median clock offset of the three fastest replies, and report half the third RTT as an approximate uncertainty. Wait for both devices to sync. The host starts a run with immutable ID, seed, rules version and future beat times. Preload audio and schedule it locally. Resync at the breather in the game. The spike holds the offset fixed within each run.
3. Judge locally. Default tolerance is ±min(90 ms, 18% of a beat). The optional relaxed setting admits taps up to 125 ms late. The 125 ms gold warning and device audio trim are independent. A warning gives the player time to anticipate. Adding that same delay to every animation would spend the entire 120 bpm visual budget.
4. Show a valid local move on the next frame. Send one intent per seat per beat. Relay accepted movement immediately. Mark ownership as pending. Close once every active seat has submitted or at beat +160 ms. A tap 125 ms late leaves only 35 ms to reach the server. Record rejections separately. The spike alternates the winner of a simultaneous claim by beat parity.
5. In the game, persist accepted intents uniquely by room, run, beat and seat. Each server may attempt resolution. Read the last snapshot and inputs, run the shared pure step, then atomically check the previous beat, input revision and run before saving the new snapshot and publishing its events. Retry stale reads. Apply each confirmed beat once in order. On a gap, fetch a snapshot and replay remaining local predictions.
6. Resolve simultaneous movement before interactions. On collision, bounce both elves and drop both carried gifts on distinct reachable free tiles in deterministic order. Keep overflow in hand if no tile is free. Rotate priority on competing pickups. Preserve paper and hidden identity through drops. Send shape and paper only for wrapped presents. Never duplicate or destroy a gift on correction or disconnect.
7. Rejoin from the current beat and seek audio to the room timeline. Release a disconnected carrier’s gift once after a grace period. Test expiry, instance changes, a full round plus lobby wait, and a reset with stale packets. The timing spike marks interrupted samples invalid and requires a clean rerun.

**Decision test** — create a room, copy the invite, join on the second phone, check both clock labels, then start 100 → 120. Use phone speakers. Tap Step as the dots meet, reverse unexpectedly and skip one beat. Save both CSVs. Compare the same route over Wi-Fi and then with one phone on mobile data. Repeat at least three rounds per condition. Keep route, tempo, device, uncertainty and rejected counts with each result.

| Measure | Interpretation |
| --- | --- |
| Tap → local frame | Input responsiveness. Aim for the next rendered frame. |
| Peer tap → remote frame | Estimated transport plus rendering, affected by both clock estimates. |
| Beat → remote frame | What the partner sees against their music. Target p95 ≤150 ms at 100 bpm and ≤125 ms at 120 bpm. |
| Decision time and rejected steps | Check contested actions independently. A smooth prediction can still be reversed. |

A frame callback estimates onset. Film both devices and the clicks together to check physical display and speaker skew. Treat a missing peer, interrupted run or persistent disagreement as a failed test. With 16 samples p95 is the slowest observation, so pool comparable rounds. Ship solo if co-op misses the budget or cannot recover reliably.

- **Shared fixture** — Version one round definition (tiles, spawns, bays, beat offsets, phase boundary, stem IDs), one action format and one snapshot (round, beat, phase, elves, facing, held IDs, ground gifts, orders, score). Include a contested pickup, a blocked step, one delivery and a reset. Keep hidden future demand out of player-visible state.

Use the breather to resynchronise clocks and reconcile outstanding actions before the new count-in.

## Solo release checks

1. A newcomer can start on a portrait phone, stock, hear the warning, ship one correctly wrapped gift, finish and replay without refreshing. After assets load, disconnecting the network has no effect on solo play.
2. Skip a beat, double-tap, tap offbeat and walk into a parcel. Check action count, orientation, immediate feedback and unchanged score.
3. Pre-wrap two similar toys in the same paper. Forget which is which. Inspect every visible and audible state. Unwrap one in a distant aisle, return to a station and rewrap it. A wrong load keeps the parcel. A correct final gift scores once.
4. Hold a parcel across the phase break. Try moving during the countdown. Confirm the board freezes, no request leaks early, and supply resumes during shipping.
5. Block an outlet and a station approach. Recover without restarting. Throw over a pile and attempt a throw with no legal landing. Account for every emitted gift exactly once.
6. Run the same replay twice. Compare state after each beat, including throw targets. Restart and ensure no previous inputs, music or score events survive.

**Deliver** a playable build, a short deterministic winning replay, test instructions and a list of trial values changed during playtesting. Keep the solo entry point available independently of the multiplayer build.

## Prototype and playtest checklist

1. **Network and feel.** Run the two-phone sprite test. Test 100 → 120 first. Reverse direction, skip a beat and watch the other elf. Compare local tap to first animation frame, beat to remote frame, and remote tap to frame. Check late and rejected attempts separately. Use a quarter beat as the initial remote p95 budget. Test with one device on mobile data.
2. **Optional music playtest.** Run from an empty aisle into a crowded one, pick up a gift and throw it away. Does the changing arrangement make you want to do it again? Keep the pulse clear and transitions smooth. Try this during integration.
3. **One-thumb logistics.** Paper grid or crude phone mock. Walk up to a gift, turn against it, take it, carry, place, throw over a blockade. Repeat at finale tempo. Watch for unwanted steps when trying to face empty floor. Decide the turn rule before polishing controls.

The remote p95 budget is one quarter of a beat, or 15,000 divided by bpm in milliseconds. At 120 bpm, an input 125 ms late consumes that entire budget before transmission. Frame timestamps estimate visible onset. Verify the feel on physical phones.

## Decisions for playtesting

| Question | Starting point | What to watch |
|---|---|---|
| Can the elf turn to place a parcel without a fiddly detour? | One tap faces and tries to step. | Try placing onto an adjacent empty square when facing away. |
| What makes the beat feel fair? | 125 ms visual lead, ±90 ms input window at 100 and 120 bpm. | Compare misses and perceived synchrony on two phones. |
| How much can a player see away from the bay? | Reveal orders adjacent to the sleigh. Hide them on departure from the bay. | Check whether players can remember enough to act. |
| What should the countdown count? | Try beats, then seconds. | Test whether a newcomer can prioritise two distant sleighs. |
| What happens to an incomplete load? | Return the gifts to reachable floor or the factory queue at expiry. | Confirm the timer cannot destroy recoverable gifts. |
| How should throws and spills behave in tight spaces? | Throw over piles, stop at walls, keep overflow in hand. | A trapped elf should still have a legal recovery move. |

The [original moving-elf experiment and source](https://github.com/yanqingcheng/elf-latency-spike/pull/1) are a separate engineering experiment. It uses 16 beats per phase, a metronome and independent tracks. The game’s short build uses 16 stocking beats and 32 shipping beats. The local test verified movement agreement. Physical two-phone latency and perceived audio alignment still need a playtest.

## Copy-ready work prompts

Give each owner the brief and the same fixture. Start each prompt with “Implement only the named release scope. Preserve the hosted two-phone path. Agree any interface change with the integration owner. Return a runnable check and remaining risks.”

**Multiplayer** — “Build strand B against the shared beat function. Start with moving elves on two phones. Test timing with a deliberate skipped beat and a reversal. Add authoritative collision spills and simultaneous grabs. Compare solo and server replays. Return a hosted link and timing results.”

**Solo game** — “Own strand A and the shared rules. Make the complete two-movement round playable offline with one elf. Include pre-wrapping, hidden contents, unwrapping anywhere, station-only wrapping, recovery from mistakes, the warning and count-in, orders and restart. Expose the same rules to the room without networking imports. Provide a deterministic replay.”

**Music** — “Produce the short R1 backing and two stems plus beat offsets first. Make it fun to run between piles just to change the mix. Then deliver the two fixed-tempo arrangements, aligned stems and beat table. Check sparse, dense and carried-gift mixes at the finale.”

**Level and balance** — “Use the fixture to build one irregular R2 warehouse and a schedule for small and larger teams. Count walking and handling beats. Show a feasible first order, a blocked conveyor, a recoverable gift wall and a hectic final passage.”

**Lobby** — “Build R3 with fake round results until the room interface lands. Demonstrate idle, queued, admitted, returned and disconnected states. Keep demo access explicit. Add Mrs Claus and wardrobe after turnover works.”

**Launch and trailer** — “Use the winning replay to capture real gameplay. Follow the trailer plan above. Return the MP4, clean recording, final tweet draft and verified GPT Sites play URL. Check that every claim matches the build.”

## Qing’s design notes in her own words

Selected passages from 17 December 2026. The timed passages are excerpts recovered from the earlier dictation. The arrangement excerpt comes from the morning conversation with Alph. The remaining later passages come from the chat. Punctuation, obvious speech recognition errors, fillers and repeated starts have been cleaned up. An ellipsis marks a cut within a passage. This is a partial record. Where the conversation changed direction, the implementation sections above use the later decision.

### Premise and handling · 15:01–15:02

> So the core idea is, let’s design a game that is Crypt of the NecroDancer meets Wilmot’s Warehouse with a Christmas theme. … Is this even feasible, right? Latency-wise.

> You’re elves at the North Pole, it’s all very Christmassy, and you get shipments of presents in from the gift factory. Like, maybe they dump off a conveyor or something. And then you have the sleigh teams ready to go on the other side … and they come regularly with what they need, right?

> Maybe it’s better to just pick up a gift and put it down … so that’s over the top of your head, and then you can see which square, like the square that’s in front of you is highlighted so that you can see what you’re picking up and what you’re putting down, and where you’re going and stuff.

> Wilmot’s Warehouse meets Overcooked meets Crypt of the NecroDancer. So, like, we could totally have the environment be moving and all sorts of chaos, right?

### Rhythm, space and throwing · 15:06–15:14

> If you miss the beat, you don’t get to move.

> If it’s fewer people starting a game than the capacity, then the difficulty scales to the number of players so that even if there was just a couple of players testing it, it’s still a good game, right?

> We could even dynamically scale the game room.

> Ideally the latency on the multiplayer side is good enough that you can see everyone else basically smoothly moving, like maybe a quarter beat behind you.

> Yeah, I think once a present is being put down, it should block movement.

> Maybe add a throw mechanic so that you don’t get stuck. You can throw the gift you’re currently holding and it sails over the other gifts and lands … like between five and ten squares away, whichever the first one is free or something.

> I think it’s much funnier and also easier for concurrency to not highlight the landing square in advance. So the gift or the toy will magically land somewhere safe if it’s available, but you can’t predict where it’s going to land if there’s stuff in the way.

> Yeah, and it would be much funnier if it was a circle rather than a band because that’s much more realistic. It’s just like, you’re an elf, you’re bad at throwing.

### One thumb and a big world · 15:15–15:20

> We need a little phone interface ’cause most people will probably be playing on their phone.

> I think pickup should cost a beat as well, otherwise it would play really weirdly. What do you think?

> Shouldn’t we aim for one-thumb playing?

> No, no, no, you can’t have more than one tap. That’s one key. It needs different buttons. The throw button needs to be separate.

> Oh, no, no, no, the playable area should be, like, huge. That’s what makes Wilmot’s Warehouse fun. It can be irregular. You only see a subset of it. And people on their phone will see a different shaped subset. But everyone’s moving around anyway.

> I think a minimap, otherwise you get really lost.

### Lobby and returning players · co-op excerpts

> When you finish, you’re kicked back out to the lobby, the next people in the queue get to have a go.

> I think the lobby should just be a separate room … So just think Realm of the Mad God lobby with its own soundtrack, which can still be dynamic, right?

> We’ll just put our dev team on priority for the lobby.

> You could go up to Mrs. Claus to change your outfit based on your achievements and she’s singing or something.

### Orders, offscreen information and scoring · 15:23–15:27

> I think some overlap, but distinct phases … stuff keeps arriving … for like maybe the first third of the level … there’s no sleighs coming.

> You just have a little exclamation mark marker showing the direction that the sleighs are in and then you have to go up to the sleighs to see what they want.

> So just those arrows on the outside of your screen, showing the sleighs that are currently off camera.

> I was going for the number in it counts down to show you how much time is left in seconds, or beats. Ah, beats would be way more fun. … No, wait. Seconds or beats? TBD. We can change that easily. And the ring around it shows you how full it is.

> If it’s nearly full, it’s quite green. If it’s not at all full, it’s red.

> Oh yeah, good point. Yeah, team score. … I think just for simplicity, just a score per sleigh.

> And we can have it be like you earn a jingle bell or something.

### Music and pace · later decisions

> I want a really modern video game style, a really maximalist arrangement of this by Astra, and then just a really basic layer of that is a global soundtrack. The rest of the parts are all coming from the different gifts.

> I don’t think spatial music has to be information. It should just be for fun.

> We should not exceed the tempo of level 4-3 Crypt of the NecroDancer.

> The fact that it’s playable at much slower tempos, and Crypt of the NecroDancer has such an aggressive difficulty progression, and it’s all newbies today, means that, actually, we can give ourselves quite a sensible and relaxed tempo progression to hide our latency difficulties, right?

> Oh no, we’re not doing different levels, but remember, we’ve got the warehouse phase and the ship phase. I was thinking maybe, to give a decent length of playtime per round, we could have Sugar Plum Fairy for the stocking phase and the Russian Dance for the ship phase. Then we don’t need to do a smooth tempo progression, which would feel weird in a rhythm game. There can just be a little breather, some text on the screen saying “The sleighs are coming,” and some sound effects and whatever, and then 3, 2, 1.

> We can orchestrate these however we want, baby. We’re the arrangers. We’re taking these themes and using them for the video game.

### What latency should feel like

> How am I meant to test any latency if there aren’t moving sprites? Surely the ONLY interesting thing is when I see them moving?

> What I mean is, shouldn’t there be a reaction time delay? Like when I sync music videos I leave like 125 ms, I think?

> Last test I did was 125 ms.

### Wrapping, traffic and recovery

> I was thinking wrapping stations down the middle but each sleigh needs a different colour of wrapping paper. Also if you run into another player you both drop your presents so now there’s hilarious Survive: Escape from Atlantis going on.

> Yeah exactly. Like Overcooked. If you pre-make you might not need it.

> But yeah, once you’ve wrapped a present you can only see its shape and not its details.

> You can always unwrap a present and take it back to a wrapping station.

> Everything is rescuable.

### Build strategy

> In terms of the spec I think one strand should be making the single-player game in an extensible way while another strand works the multiplayer mechanics.

### Title and launch

> Also let’s call it The Crunch Time Before Christmas. Should resonate with devs.

> The elves are rushing to ship, very literally!

> The goal is to ship something to GPT Sites in 90 minutes and then tweet it. So we’ll need a little trailer video to go on Twitter too.

> The game just has to be launched on GPT Sites.
