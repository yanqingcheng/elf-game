# Hygiene rubrics (1 to 7)

A rubric **FAIL**s when any listed FAIL condition holds or a finding does equivalent damage
(`SKILL.md` gives the verdict rule). Check each rubric's full scope across the playable area, not
only the opening camera frame.

## 1. Visual craft, materiality and shading

Scope: every visible character, NPC, creature, prop, mechanism, effect, surface, and UI element
across the whole playable area.

1. **Materiality matched to the art direction.** Foreground characters, props, and interactive
   objects match the scene's shading, surface texture, and tonal depth.
2. **Consistent lighting and grounding.** Characters and props share the scene's lighting and sit
   on the surfaces beneath them, through contact shadows or whatever grounding the art style
   uses.
3. **Silhouette and value hierarchy.** Meaning comes from silhouette and material, state from
   position and motion, and color only reinforces them. Active characters and decision objects
   separate cleanly from the backdrop by silhouette, material, and value contrast, readable in
   grayscale as well as color. Visual richness sits in story and wear while the active decision
   occupies a calmer, more legible area.
4. **No style seams or placeholders.** No flat untextured fills, raw geometric shapes, or
   mismatched stock widgets sit beside finished art, including outside the opening frame.

**FAIL if:**

1. Any visible character, prop, or interactive object is rendered differently from the art around
   it, such as a flat untextured fill in a painted scene. Flat art throughout a flat-styled game is
   not a defect.
2. Background decoration has stronger value contrast than active characters or decision objects, or
   an operational distinction vanishes in grayscale.
3. Areas outside the opening camera frame hold unpolished placeholders or style seams.

## 2. Spatial truth, layering and physical grounding

Scope: every reachable surface, edge, transition, and depth plane, judged in motion.

1. **Collision matches the art.** Floors, ledges, slopes, ladders, walls, pits, and water or hazard
   boundaries behave as solid or passable where the eye reads them.
2. **Plausible traversal for player and NPCs.** Neither the player nor companions or background
   characters walk on open water, hover over drops or slopes, or clip through solid props.
3. **Clean depth order.** Reflections stay inside reflective surfaces, and boats, foliage, carried
   items, effects, and characters sort in a physically coherent order at every reachable position.
4. **Anchored attachments.** Held items, ropes, weapons, handles, and limbs stay attached to their
   anchors through idle, walk, climb, jump, and turn states.

**FAIL if:**

1. The player or an NPC walks on open water, floats in mid-air, or clips through a solid surface.
2. A foreground prop cuts across another sprite or mesh in an impossible depth order.
3. An interactive object or attachment visibly detaches from its holder, container, rim, or anchor.

## 3. Motion and character animation

Scope: every animated character, background actor, creature, mechanism, particle layer, and camera
move, judged from recorded gameplay video (or runs of consecutive frames at capture rate; without
one of these, mark Rubric 3 **UNVERIFIED**).

1. **Grounded articulation.** Standing or seated characters keep feet or hips planted. Idle life
   comes from breathing, head and eye turns, hand or tool movement, and cloth sway, never from
   rocking, rotating, or shearing a whole character sprite back and forth.
2. **Anticipation, contact, weight and settle.** Movement, interactions, and mechanisms ease in and
   out without popping or foot-skate. Anticipation shows what will act, contact marks where force
   lands, the state change reads at contact, and settle shows the new resting state. Ambient motion
   never masquerades as a causal cue.
3. **Arcs and secondary motion.** Flying creatures, cloth, ropes, water, projectiles, and foliage
   follow curved paths with believable inertia.
4. **Static architecture holds still.** Stone, walls, hills, trunks, and horizons never drift,
   wobble, or shimmer unintentionally.
5. **Camera feel.** The camera leads movement smoothly, frames the space ahead, avoids jarring
   snaps on target changes, and supports reduced motion without losing causal clarity.

**FAIL if:**

1. Any character or creature, or any prop that should bend or flex (cloth, foliage, rope), wobbles,
   skews, or rocks as a rigid whole cutout. A rigid object swinging or bobbing as one piece, like a
   lantern or a moored boat, is correct.
2. Feet skate, poses pop, animation jitters over sustained watch, or state changes visibly miss the
   moment of physical contact.
3. Static architecture drifts or shimmers unintentionally, or camera snaps disorient the player.

## 4. Controls and action feedback

Scope: every supported input mode (pointer, keyboard, touch, gamepad) and every interactive target.

1. **Predictable control.** The player always knows which character, unit, tool, or mode they
   control and why. Moving or clicking never silently hands control to another actor or mode
   without clear player intent and unmistakable visual and audio confirmation.
2. **Visible affordances and signifiers.** Interactive objects, climbables, carryables, and mode
   switches announce themselves on hover or proximity through cursor change, highlight, or diegetic
   cue. Core controls are discoverable in play, not buried in a pause menu.
3. **Immediate local feedback and responsiveness.** Every click, keypress, pickup, drop, use, or
   refused action answers "did that hit the object I meant, and what changed?" promptly on the
   affected object, distinguishing accepted, rejected, and out-of-reach actions without sluggish or
   ambiguous lag.
4. **Consistent input grammar.** A verb learned early obeys the same rules in later levels, and
   every supported input mode can carry out the same tasks.

**FAIL if:**

1. Clicking near ground, sky, or an object silently swaps the active character or mode in a way
   that feels arbitrary.
2. A player triggers or picks up an object without realizing they commanded it, or cannot tell
   whether an action was accepted or refused.
3. Basic controls cannot be learned without opening a pause menu or guessing at unlabeled icons.

## 5. Onboarding and scene orientation

Scope: from the title screen through the first completed objective, and the opening of every
chapter or level.

Score this from the blind player's early-pause answers (before the first objective is complete),
paired with your own check of the onboarding text. For a later chapter, count what earlier chapters
taught as already known and judge orientation in that chapter's opening scene. The four questions
the player should be able to answer in their own words are:

1. **Place:** what kind of game and world this is, who I am, and what allies, tools, or threats are
   with me.
2. **Situation and stakes:** what is happening in this scene right now, why it matters, and what
   progress or trouble would look like.
3. **Hands:** what I can do right now, and to which visible objects.
4. **Next move:** what invites me to act or explore next, without handing me a step-by-step recipe.

Also check:

1. **One piece at a time.** Each opening beat introduces at most one unfamiliar layer (place,
   partner or tool, mechanic, stakes), rather than dumping all four on the first screen or opening
   with several unexplained systems at once.
2. **No term before its introduction.** Player-facing text never relies on a term, name, or rule
   the game has not yet shown on screen. Check the text yourself (protocol §3).
3. **No orphan objects.** Every prominent pickup or glowing item visibly connects to a situation in
   the scene, so the player never wonders why they picked it up.

**FAIL if:**

1. At the early pause (for a later chapter, the chapter pause), the blind player cannot say who they are, what their main tool or companion
   is, where they are, or what they can interact with, or describes a UI menu instead of a world.
2. A new game skips its introductory area, dumps place, rules, and stakes together on the first
   screen, or opens a chapter with several unexplained systems at once.
3. Player-facing text depends on a term, name, or rule the game has not yet introduced, or a new
   gameplay visual appears with no hint of what it does.
4. A prominent pickup has no visible link to the scene's situation.

## 6. Visual causality, puzzle integrity and agency

Scope: every puzzle, contraption, tactical choice, or causal sequence.

1. **Visual causality with text masked.** Every consequence the player can trigger reads from the
   rendered scene alone once captions, status banners, and hints are removed. Text may deepen or
   frame an event, but never carry understanding alone. An effect shows when something happened and
   not when nothing did.
2. **Hypothesis room.** A tempting wrong attempt is legal, fails or tightens for a visible physical
   reason, and leaves the player able to say "I should have seen that" rather than "I clicked out
   of order."
3. **Real, perceivable choice.** The player can see that a decision is open, live alternatives
   stand together on screen named by physical gesture rather than verdict, and repeatedly taking
   the first enabled action cannot win. A scene that technically branches in code still fails if
   the player experiences it as choiceless. Walk the first-action path yourself (protocol §2).
4. **State talks back.** Intermediate physical changes alter what later actions do; the scene is
   not a passive lock waiting for a fixed click sequence.
5. **Of-course diagnosis and fair, consistent rules.** The same action in the same visible state
   produces the same outcome. After failure, the player can point at visible objects and disclosed
   rules to explain why, rather than hitting a hidden flag or unannounced rule.
6. **Everything earns its keep.** Every object that looks interactive responds meaningfully or is
   clearly scenery. No misleading affordances, leftover chrome mistaken for the puzzle, required
   red herrings, or unexplained invisible walls.
7. **Dignified hints and safe experiment.** Ordinary help never prints the winning sequence before
   the player asks. Optional hints point to where to look or which physical detail to notice,
   restoring thought without scolding or framing assistance as cheating. Experimenting and retrying
   feel safe and never threaten unrelated progress.

**FAIL if:**

1. With text masked, a reviewer watching a triggered mechanism cannot tell what changed or why, or
   the picture shows an effect that did not happen.
2. Solving needs blind hotspot hunting, an unannounced hidden rule, inconsistent state behavior, or
   executing a prescribed recipe with no perceivable choice.
3. Repeatedly taking the first available action wins a choice-bearing scene.
4. Ordinary help gives away the winning sequence before the player asks, or hints or assist scold
   or shame the player.

## 7. Legibility, accessibility, voice and continuity

Scope: all player-facing text, UI chrome, comfort and access paths, audio equivalents, and session
continuity.

1. **Legible text.** Titles, captions, hints, HUD labels, and menus stay crisp (WCAG AA contrast or
   better) over bright and dark scenes, at every screen size the game supports, with nothing
   clipped or overlapping. Each message stays up long enough to read, even when several arrive
   together.
2. **Spoken, concrete voice.** Captions, hints, dialogue, and labels pass a read-aloud test: plain,
   concrete, sensory language tied to visible objects or recent events, with varied sentence
   rhythm. No clause pileups, explained jokes, preachy lectures, telling the player what to feel, or
   generated-prose tells (such as metronomic sentence length, synonym cycling, or "not just X,
   but Y").
3. **Equivalent access.** Every supported input mode (keyboard, pointer, touch, gamepad) can make
   the same decisions without dead ends or overflowing panels escaping focus and scroll reach on
   standard viewports. Color is never the sole cue for a state; reduced motion keeps every causal
   checkpoint; every mechanically informative sound has a visual equivalent.
4. **Comfort and steady frame pacing.** Ambient animation yields to the active decision rather than
   drowning it out, and frame pacing stays smooth enough that stutter never blurs weight or causal
   timing.
5. **Operational continuity.** Save, load, pause, resume, restart, retry, undo, chapter navigation,
   and backtracking restore a coherent playable state, truthful status counters, and sensible focus
   with no broken assets or runtime errors. Undo, retry, and reset have distinct labels, and the
   player can predict what each will keep versus discard.

**FAIL if:**

1. Player-facing text is unreadable over the art, clipped at a supported screen size, replaced
   before it can be read, or stilted, preachy, or full of generated-prose tells.
2. A player using a supported input mode, or a colorblind, deaf or muted, or reduced-motion player,
   loses access to a decisive action or causal cue, or an interactive panel traps or loses keyboard
   focus.
3. Pausing, resuming, restarting, retrying, saving and loading, or backtracking strands focus,
   shows untruthful status, loses progress, or leaves a level broken.
