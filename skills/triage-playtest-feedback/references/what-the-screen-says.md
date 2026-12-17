# What the screen is telling the player

Use this to decide whether something on screen means anything, and what to do about it. It covers
sound, motion and floating words as well as pictures.

Take one player at one moment, such as "forty seconds in, has two abilities, has never seen a
storm". Write the sentence they would say about the thing ("I'm calming something", "that's just
what this button looks like"), then compare it with what the engine did. It
will be one of these:

1. **Structural signal:** it reports something true that the player can use. Keep it, and check that
   it reads without text, that it appears every time the thing is true and never otherwise, and that
   it makes sense to someone who has not seen the other case. A fainter ring that means "nothing to
   act on here" says so only to a player who already knows the bright one, so draw nothing when
   nothing happened. If the signal is true but the player cannot tell what it means, such as a
   sparkle on a parcel they have picked up, show the result itself: the parcel in their hands.
2. **Honest ambient life:** it makes the place feel alive and claims nothing about the rules, such
   as breathing creatures or moving leaves. Keep it quieter than the signals near it. Judge anything
   that starts when the player presses something as a signal, whatever it was meant to be, because
   players read it as what the press did.
3. **False signal:** the player takes it to mean something and is wrong. It may claim an effect
   that did not happen, miss or deny one that did, or suggest something that is not there, like a
   stone that wobbles as if it could be used. Remove it if nothing true lies behind it. If something
   true does, draw it from the same value the engine acted on, at the place where the effect
   happens. A common cause is drawing code that works out "is this working?" for itself with a
   slightly different rule from the engine's. Fix the picture before adding a caption, which would
   leave the false signal in place.
4. **Discoverable deception:** it misleads on purpose, and the player can find out through play, such
   as a mirage. It is part of the game. If the player has no way to find out, it is a false signal.
5. **Nothing:** the player takes nothing from it and nobody was misled. It may still be worth
   removing.

To test a signal, capture the same action where it works, where there is nothing for it to act on,
and at the edge of its range. Show one capture at a time, without text and without saying which it
is, to someone who has not seen the code, and compare their answer with the engine's record. If
they need to see two captures to tell, it does not read in play.
