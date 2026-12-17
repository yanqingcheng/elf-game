---
name: triage-playtest-feedback
description: Turn what a player said about a game into a cause, a sweep for everything with the same cause, and the smallest fix that answers it, checked before and after. Use when a playtester or the game's owner says how it looked, read, played or felt, and before editing the game in response, for example "is anything actually happening when I press this?", "I don't know what this text means", "why did it do that?", "too much, too fast" or "this menu feels tacked on". To judge a build when there is no feedback yet, use review-game. Not for a crash or a failing test.
---

# Triage playtest feedback

A player's remark describes a symptom they met in one place. Find what in the game produces it,
fix it everywhere it happens, and leave the game clearer and, where you can, smaller.

The easy mistake is to polish the example in the remark. Told that abilities unlocked too fast, one
agent spaced out the main unlock ladder. Getting stuck opened abilities by a second route, so a
player who kept getting stuck still had new ones arriving seconds apart.

## Diagnose before you edit

1. **Keep the player's words.** Write down each remark as it was said, with your reading beside it,
   marked as yours. If two readings would lead to different fixes, let the evidence pick one, and
   ask the player if it does not.
2. **Stand where the player stood.** Play to that moment, or step through the footage, and answer
   as someone who has seen only what had been on screen by then: what did they know, what did they
   think this was telling them, and what did they know afterwards that they didn't before? You have
   read the source and they have not, so write their side down:
   - For a picture, animation or sound that might mean something, use
     [references/what-the-screen-says.md](references/what-the-screen-says.md).
   - For confusing words, a hint that did not help, "why did it do that?" or "too much at once",
     keep the table in
     [references/player-knowledge-ledger.md](references/player-knowledge-ledger.md).
3. **Reproduce and measure it.** Save the build, the seed or save, and the inputs, so that you can
   repeat it exactly after the change.
4. **Find the cause and sweep its class.** Name the cause in a form that could be true of other
   places, such as "a popup that can be dismissed by the key the player is already pressing". List
   every place it could apply from the code, and give each one a verdict, including those that are
   fine. Fix the ones that share the cause in this change, and track anything else you find. Close
   to a deadline, fix the places that stop a first-time player first and track the rest.
5. **Say what would show that the fix failed,** before you make it.

If the evidence shows the game was already telling the truth and the player was curious rather than
misled, explain what happens and stop. A remark does not always need a change. If you cannot
reproduce it, report what you tried and what would settle it.

## Choose the smallest change that answers it

Everything on screen competes for the same attention, so adding something to explain a confusing
thing often makes the complaint worse. Consider these in order:

1. **Remove it,** if a player would not notice it had gone.
2. **Fold it into what the player already does.** Letting the usual buttons pick an option in a
   menu is not enough: the choice should arise from play and change what happens next.
3. **Make it tell the truth,** by showing it only when the thing it reports is happening.
4. **Add something,** when the first three cannot answer the remark. Say what it replaces or what
   attention it costs.

Cutting a whole system is the owner's decision. Bring the evidence and your recommendation.

A fix for one complaint can cause another: a popup that explains a choice also interrupts play.
Check the change against pacing, pictures, words and controls, whichever it touches. Spacing things
out can also leave a player stuck without the ability the next obstacle needs. Where a rule could
catch the cause, add it to the project's tests or simulation.

## Close the loop

1. Repeat the saved run and compare it with what you recorded before the change.
2. Reach what you changed by playing the running game, at phone and desktop sizes if it supports
   both. For anything that interrupts play, arrive with an input held down, because that is how
   players will meet it.
3. For a change a first-time player has to understand, show the result to a fresh agent without
   saying what it should mean, and compare its reading with what the game did. For a chapter or a
   release, have someone who did not build it run `review-game`.
4. Tell whoever gave the feedback, for each remark: the cause, what you swept, what you removed or
   changed, what the check showed before and after, and what is still unproven. Agents can show
   that a signal is true, readable and well spaced. Whether it now feels better is for the player
   to say, so name what to look for next time they play.
