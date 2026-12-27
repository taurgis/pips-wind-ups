# AX3 The mat as buttons

## Status
Done, but not tried on a device with Switch Control or VoiceOver.

A switch, a screen reader and the Tab key can play: a real, named button lies over every toy on the mat. The buttons come from `ui/board-buttons` of pips-engine (design.md section 3, architecture.md). A child who plays with a finger sees and feels nothing of it. A mat of one's own already had buttons over its tiles while it is made (F6b), and has them over its toys now while it is played.

## "Done when"

| Line | How it was checked |
| --- | --- |
| The first level of every lesson is solved with Tab and Enter | `tests/e2e/buttons.e2e.mjs`, on the built game in Chromium |
| Names in 16 languages, no two alike | `tests/ui/play/board-names.test.js` builds the names of every level in every language. No native speaker has read them |
| axe is clean | No WCAG or best-practice finding on a play screen at 375 × 667, 1024 × 768 and 667 × 375, with and without the focus on a button. Run by hand; it is not a lasting test |
| A finger plays as before | The browser test checks that what lies under a finger on a button is the canvas, and the other browser tests play by finger as before |

## Not checked
A real iPad or iPhone, Switch Control, VoiceOver, Voice Control, Safari. A child. The plates, holes and boxes on a mat are not named, only what they block (a toy that cannot go does not say "can go"). The three surprises of an evening have no button.
