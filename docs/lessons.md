# Lessons from Pip's Pocket Forts

Taken from its code, documents and 230 commits, read on 2026-12-21.

## What went wrong, and what we do instead

| What happened there | What we do here |
| --- | --- |
| Four files grew to 995-2,542 lines (`BoardScene.js`, `ui.js`, `main.js`, `styles.css`). They were also the most edited: `main.js` in 46 commits, `styles.css` in 36. Ten merges had conflicts, most often in `main.js` | One owner per file, stubs first, CSS per feature, a limit of 400 lines |
| The lowest supported browser moved from iOS 16.4 to 15 late, which needed polyfills, a lower build target and new checks | iOS 15 from the first commit, checked automatically |
| Documents fell behind: they still said 120 levels and iOS 16.4 when the game had 200 levels and iOS 15 | Few documents. The change that makes one wrong also corrects it |
| 143 MB of evidence and screenshots in the repository | Screenshots stay out of the repository |
| Checks passed on a computer and failed in CI: a newer Node version, and time limits on slow shared machines | Node 22 in both places, time limits only locally |
| Languages went from 4 to 16 late. Loading each separately showed raw text keys when one string was missing | All 16 planned from the start, bundled together, added once the texts are final |
| The computer-spoken recordings had an unclear licence and were removed | Speech from the device, sounds made by code |
| Some levels let the opponent do nothing for minutes until the owner noticed; the level checker had no check for it | Check what a level teaches, not only that it can be won |
| A frame-rate cap to save battery would have made the automatic quality jump up and down, and was dropped in review | No cap. Stop drawing when nothing is visible |
| No child has been observed playing; it says so itself | The child test comes after level 10, before the other 30 |

## What worked and comes along

- Rules without a picture, shared by the game, the tests and the tools. Every level is checked by the same code a child plays.
- Soft-toy look with toon light and ink lines, all built by code. The owner found the first lines too thick, so use the thinner, softer ones.
- Three qualities that adjust themselves, starting carefully on older iPads.
- Safe saving: a checksum, a backup copy, and repair field by field.
- Updates that never reload the game under a child's hands.
- Sound off at the start, with a friendly invitation. This was the owner's choice.
- A hand that shows what to do, a voice made of chirps, and read-aloud per line.
- A solved screen with one large button, no pressure and no numbers to compare.
- A nearby tap chooses the closest piece, and never one further away because it would be more useful.

## What this game does not need

An opponent and its skill model, islands, roads, marching animals, number labels on the board, free camera movement, stars, stickers, medals and the daily island. The camera is fixed: turning the view would hide directions, and accidental panning was a common problem.
