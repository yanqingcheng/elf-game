# Review protocol

## 1. Capture and watch gameplay video (Rubrics 1 to 4)

Record gameplay video of each chapter or element in scope at the game's native viewport. For a
browser game, Playwright's built-in recording (WebM, at roughly 25 frames a second) is enough to
show whole-sprite wobble and foot-skate; for full frame rate, screen-record the browser with
`ffmpeg`, which also extracts frame runs and grayscale frames. Say in the report which you used.
Cover:

1. Entry and several seconds of idle world life with no input, to expose rigid cutout wobble,
   broken ambient loops, and confusing opening frames.
2. Traversal of every reachable floor, slope, ladder, ledge, water edge, and hazard boundary,
   including areas outside the opening camera frame, to catch walking on water, floating figures,
   foot-skate, depth-sorting bugs, and unfinished off-screen art.
3. Switching characters, tools, or modes, and using every key object through each supported input
   mode, to test for silent control swaps, missing local feedback, and detached attachments.
4. A plausible wrong attempt, the real solve, and everything through any release beat into the next
   scene, to check visual causality and scene transitions.

Watch the video directly if your runtime can read video. If it cannot, extract runs of consecutive
frames at the capture frame rate around each moment of motion, because wobble, foot-skate, and
pose-popping happen between adjacent frames and vanish from stills sampled seconds apart. Note in
the report that you reviewed consecutive frames rather than video. If neither video nor consecutive
frame runs were inspected, mark Rubric 3 **UNVERIFIED**.

Convert at least one representative active frame to grayscale to check Rubric 1's silhouette and
value hierarchy.

## 2. Check visual causality with text masked, walk the first-action path and sweep dumb policies (Rubrics 6, 7 and 8)

A model told to "ignore" visible captions still reads them, so take the text out before judging
visual causality:

1. Hide captions, subtitles, status banners, and hints at runtime (using a debug setting or an
   injected style; text drawn on a canvas needs a flag in the renderer), or crop or blur them out
   of the interaction and solve clips. If you cannot mask them, mark Rubric 6 **UNVERIFIED**.
2. List every consequence the player can trigger in the clips and name the rendered change that
   carries each one. Pausing just before a consequence and predicting what happens next from the
   image alone is a sharp test.
3. Any consequence that only makes sense once you read the text fails Rubric 6. Route it to the
   builder as a visual defect, not a copy tweak.
4. Check that the picture agrees with the engine. Capture each main action where it works, where it
   has nothing to act on, and at the edge of its range, and compare what each capture shows with
   what the game's state says happened. Drawing code often decides "is this working?" by its own
   slightly different rule, so it plays an effect when nothing happened or stays still when
   something did.

Then walk the **first-action path** on each choice-bearing scene: repeatedly take the first enabled
or default action to verify it cannot win, and check that live alternatives stand visibly together
and are named by physical gesture rather than verdict.

Where the game can run without its renderer (a pure simulation, a test harness or a scripted UI),
extend this into a **dumb-policy sweep**: play full runs under a few simple fixed policies, such as
always the first action, one verb repeated, following the game's own hints, and random, across
several seeds and starting choices. Log the outcomes and what the player would have been shown, with
times. A sweep runs many lives in the time a
blind sitting runs one, and catches what unit tests and a single life miss:

1. A dumb policy that does as well as intended play: a dominant strategy (Rubric 6).
2. Stakes that never bite, such as every run ending the same way or a danger that never kills
   (Rubric 8).
3. A mechanic that runs out, caps silently or stops varying over a long run (Rubric 8).
4. A state where following the game's own hint traps the player, or a loop with no way out
   (Rubrics 6 and 7).
5. New abilities, popups or terms arriving in bursts, by any route, including the ones that open
   when a player is stuck (Rubric 5), or messages replaced before a first-time reader could finish
   them (Rubric 7).

## 3. Run a solution-blind sitting, check term introduction and audit the teaching (Rubrics 5, 4, 6, 8 and 9)

1. Start the game yourself and give the blind player a URL or standalone built copy outside the
   source tree, so source files, design docs, tests, and git history are not beside it. Prefer a
   production build to a development server, which usually serves source files and source maps at
   the same address. If you were given only a development server, build a production copy with the
   project's build script; if there is none, use the development server and note in the report
   that source was reachable. Check that the player can reach the address from where it runs;
   `localhost` inside a container or remote sandbox is not your machine. Check too that its tools
   can make every input the game needs, such as holding a key or two touches at once. An agent that
   looks at a screenshot and then acts cannot keep time with a rhythm or reflex game: ask the
   builder for a slow mode, test the timing itself with scripted input, and say at the top of the
   report that a person still has to judge how it feels.
2. Choose the entry point. For an opening or whole-game review, use a clean save at the title
   screen. For a later chapter, use a save or chapter select that gives nothing away; if none
   exists or the chapter leans on earlier lessons, have the player start from the beginning and
   stop at the end of the chapter under review, filling in the brief's chapter pause so that
   Rubric 5 has evidence from that chapter's opening. Set a time limit long enough for a human to
   finish the stretch; a player who reaches it while stuck has told you where and why, which is
   evidence, not a failed sitting.
3. Dispatch a fresh agent as the blind player, preferably from another model family, with the player prompt from
   `references/blind-player-brief.md` (filling in only the bracketed parts) and nothing else. Add
   no design context or rubrics, because anything you know leaks into the dispatch and shapes play.
   The harness can leak too: many give an agent its folder's `AGENTS.md` or `CLAUDE.md` and recent
   commit messages before your prompt. Start the player from an empty folder outside the repo where
   you can. Some delegation tools always run a child in your own project; with one of those it takes
   a separate session on an empty folder, so ask the user. The brief asks the player what it
   was already told; if that includes how the game works or what it is for, report the sitting as
   not blind and mark Rubric 5 **UNVERIFIED**.
4. Wait until the player reports that play has ended, then send the recap questions from the bottom
   of `references/blind-player-brief.md` in a second message. Holding them back keeps the questions
   from steering what the player notices, and answering from memory tests what actually stuck.
5. Read the log for what the player expected against what happened, where they were confused or
   stuck, and what they enjoyed, and map those observations to Rubrics 4, 5, 6, 8, and 9 yourself.
   Tell **stuck on the idea** (productive insight-stuckness, which puzzle games want) apart from
   **stuck because hidden** (an unseen control, affordance, or undisclosed rule, which is a defect)
   before scoring any stuck moment.
6. Run the **term-introduction check** yourself: read onboarding, briefing, and task text in play
   order for any term, name, or rule used before the game has shown it on screen, and look for any
   new gameplay visual (a hazard, a weather, a marker) that appears with no hint of what it does.
   Agent sitters absorb premature terminology without complaining, so never rely on the blind
   sitting alone to catch it.
7. When Rubric 9 is in scope, run a **source-fidelity audit** after play. For each mechanic that
   carries the taught idea, read the primary source, the design notes and the implementation side
   by side, and check that the meaning holds in four places: the source, the story world, what the
   player perceives, and the engine's state. Near enemies often hide in code that the docs
   describe faithfully, such as a many-dimensional idea stored as a few fixed values, or an inquiry
   reduced to a timer under evocative prose.

## 4. Check legibility, voice, access, audio and continuity (Rubric 7)

1. **Viewports:** inspect renders at every screen size the game supports, in bright and dark scenes, for
   contrast, clipped text, and overflowing panels. Force each state of the interface (every popup,
   panels open and closed, the longest message) at each size and compare the elements' rectangles
   for overlaps, since the opening screen rarely shows them.
2. **Read aloud:** read every new or changed caption, hint, dialogue line, and UI label aloud in
   context, checking rhythm, concreteness, tone, and generated-prose tells, and whether each message
   stays up long enough to read, including when several arrive together.
3. **Access:** complete one whole interaction with each supported input mode on its own (for
   keyboard, checking focus visibility and scroll reach) and with reduced motion, and confirm no
   state relies on color alone.
4. **Audio:** headless captures usually drop sound, so record with audio enabled or inspect live
   audio events directly, and confirm every mechanically informative sound has a visual equivalent.
5. **Continuity:** test pause and resume, retry, undo and reset, save and reload, backtracking, and
   chapter navigation, checking that state, focus, and status counters return intact and that the
   player can predict what undo or retry restores.

## 5. Report

1. **Scope and evidence:** the build commit, what was reviewed, paths to videos, frame strips, and
   stills, whether you watched video or consecutive frames, and which checks ran (text-masked
   causality, first-action walk, dumb-policy sweep, blind sitting, term-introduction check,
   source-fidelity audit, audio, access, continuity).
2. **Verdicts:** Hygiene (Rubrics 1 to 7) and Motivators (Rubrics 8 and 9) in two separate tables,
   never averaged. Mark each rubric PASS, FAIL, UNVERIFIED, or N/A with its reason; every
   UNVERIFIED names the check that did not run.
3. **Findings:** for each finding, state the rubric, severity (Blocker, Major, or Minor), chapter
   or scene, video timestamp or screen location, visible element, what is wrong, and what a pass
   looks like. Tie motivator findings to specific moments in play rather than numeric ratings. Cite
   code IDs only if you read the code after watching and playing to help the builder locate the
   fix. Mark class defects for a whole-product sweep. The shape of one finding, for illustration:
   "Rubric 3, Blocker, chapter 3 harbour, 00:42 to 00:47: the boatman sprite rocks as one rigid
   piece while standing; pass is planted feet with breathing and arm movement. Class defect: check
   every idle NPC."
4. **Decision:** **HOLD** or **READY** by the rule in `SKILL.md`, listing the findings or
   unverified checks that decide it (never claiming human enjoyment from agent evidence).

Send the report to whoever asked for the review, for the builder, and stop any server you started.
**HOLD** turns to **READY** only when the check that failed or did not run is done on the fixed
build, along with any check the fix could have affected. The builder's word and static screenshots
do not count.
