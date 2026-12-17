---
name: review-game
description: Review a game build, chapter, or element before a human plays it, by watching recorded gameplay, running a solution-blind player, and scoring hygiene rubrics (visual craft, spatial grounding, motion, controls, onboarding, visual causality, accessibility) separately from motivator rubrics (fun, teaching). Use when asked to review a game, audit game quality or game feel, run a pre-playtest gate, or diagnose why a game feels rough or confusing.
---

# Review a game

Decide whether a game build, chapter, or element is ready for a human player, and if it is not, say
exactly what to fix. The result is **HOLD** or **READY**, backed by evidence a builder can act on.

Static screenshots and a builder's own eyes miss what a fresh player notices within seconds: a whole
character sprite rocking like a cardboard cutout, a figure standing on open water, a click that
silently switches who you control, an opening that never says who you are. So this review rests on
recorded gameplay in motion, visual causality tested with the text removed, and a player who has
never seen the design.

## Hygiene and motivators

The rubrics follow Herzberg's two-factor split as applied to game usability:

1. **Hygiene (Rubrics 1 to 7):** if one fails, the game feels broken or amateurish however strong
   the idea. Passing all seven makes a game competent, not necessarily memorable.
2. **Motivators (Rubrics 8 and 9):** whether the player cares, wants to keep going, walks away with
   a story worth telling, and learns what the game means to teach.

Report hygiene and motivators in separate tables and never average them, because striking art or a
clever premise will otherwise hide broken controls or a baffling opening.

Score every rubric in scope as **PASS**, **FAIL**, or **UNVERIFIED**, and mark out-of-scope rubrics
**N/A** with a reason. Classify each finding as a **Blocker** (meets one of the rubric's FAIL
conditions or does equivalent damage, failing the rubric), **Major**, or **Minor** (reported for
polish without failing the rubric). The verdict is **HOLD** if any rubric in scope is FAIL or
UNVERIFIED, and **READY** only when every rubric in scope passes. A rubric is UNVERIFIED when its
main evidence is missing: video for Rubric 3, masked text for Rubric 6, the blind sitting for
Rubrics 5, 8 and 9. A narrower check you cannot run, such as an input device you cannot drive or
audio you cannot hear, does not by itself make the rubric UNVERIFIED; list it in the report as not
covered, so whoever receives READY knows what is still open.

**READY means ready for a human player, never proof of human fun or comprehension.** Agent players
have unbounded patience for dense prose and linear click-throughs, and routinely finish builds that
lose a human within minutes. Never claim human enjoyment or effortless readability from agent
evidence alone.

When time is short, start with what is most likely to lose a first-time player: the blind sitting,
then the text-masked check, then the interface at the size most people will play on. Report the rest
as UNVERIFIED. The verdict is then HOLD, and it is the owner's decision whether to launch knowing
what has not been checked.

## Roles

Keep three roles apart so knowledge of the code or design never hides first-time confusion:

1. **Builder:** makes the game and any capture scripts, and fixes findings. Never judges their own
   build.
2. **Blind player:** a fresh agent that plays the live build through ordinary player surfaces only,
   with no source code, design docs, rubrics, or hints.
3. **Judge:** reads the project's intent and rubrics, watches the captures, runs the direct checks,
   reads the blind player's log, scores every rubric in scope, and gives the verdict. May record
   captures, mask text at runtime, and read source code after play to help locate fixes, but scores
   only what a player sees and hears and never edits the game's source.

If you built or changed this game in this session, you are the builder: hand the review to a fresh
agent with this skill. Otherwise, you are the judge.

## Reference files

1. `references/review-protocol.md`: video capture, text masking, the first-action walk and
   dumb-policy sweep, the blind sitting, the teaching audit, access and continuity checks, and the
   report format. Read it before starting.
2. `references/hygiene-rubrics.md`: Rubrics 1 to 7. Read it for every review.
3. `references/motivator-rubrics.md`: Rubrics 8 and 9. Read it for any chapter, vertical slice, or
   release; include Rubric 9 whenever the game teaches a real-world domain, systems model, craft,
   or contemplative insight.
4. `references/blind-player-brief.md`: the fixed brief to send the blind player, with only the
   build details filled in.

## Steps

1. **Set the scope.** Name the build commit and check the running build is that commit, then name
   what is under review and which rubrics apply. Mark the rest N/A with a reason: one animated
   character may need only Rubrics 1 to 3, while a full chapter needs Rubrics 1 to 8, and Rubric 9
   if the game teaches.
2. **Read the project's own rules,** such as `AGENTS.md`, `CLAUDE.md`, `docs/RUBRICS.md`, or design
   intent. Project criteria extend these rubrics and never relax a hygiene bar. Where the
   project's stated art direction or genre deliberately departs from a default here (pixel art
   without soft shading, a paper-cutout puppet style, a ghost that floats, a word puzzle whose
   consequence is text), judge against that stated intent and say so in the report. A departure
   needs intent written down before the review, not a builder's explanation after it.
3. **Capture and watch gameplay video** (protocol §1), using the project's capture scripts if there
   are any, and score Rubrics 1 to 4.
4. **Test visual causality with text masked, walk the first-action path, and sweep dumb
   policies where the game runs headless** (protocol §2), and score Rubric 6, feeding Rubrics 7
   and 8.
5. **Run a solution-blind sitting, check term introduction and audit the teaching** (protocol §3) whenever Rubric 5, 8,
   or 9 is in scope, or when changes touch onboarding, controls, UI, or puzzles. Score Rubric 5
   from it and fold its log into Rubrics 4, 6, 8, and 9; without it, Rubrics 5, 8, and 9 are
   UNVERIFIED.
6. **Check legibility, voice, access, audio, and continuity** (protocol §4), and score Rubric 7.
7. **Flag class defects for a whole-product sweep.** When a finding belongs to a recurring class
   (such as rigid cutout wobble, untextured placeholders, misaligned collision, or surprise control
   switches), mark it for a sweep across the whole product so its siblings do not ship untouched.
8. **Write the report** (protocol §5).
