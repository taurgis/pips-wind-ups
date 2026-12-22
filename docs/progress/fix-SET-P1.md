# Fix SET-P1: the sum for grown-ups

Status: done

Findings S1 and S2 of `docs/audit/settings-parents.md` (package P1 there), in `ab4785b`.

## What changed

- **No easy question.** Half of the questions are times tables (6 to 9), half are sums (13 to 58). "Type the number" is gone.
- **The question stays** when the sum is closed, until it is answered right or wrong. A reload gives another one, and still ends the wait.
- **Own number keys** (`ui/base/gate.js`), no text field, so no device keyboard opens. A real keyboard works too: digits, Backspace, Enter. Arabic, Persian, Hindi and full-width digits count.
- **After a wrong answer** the sum shows the tries left. During the wait the keys are off and the seconds count down.
- **A phone on its side** has the question beside the keys.
- **Texts** are Pocket Forts' `gate.title, askMath, wrong, locked, erase, ok, cancel, answer` in 16 languages, so the title is now "Voor volwassenen" (nl). The button that leads here keeps "Voor grote mensen" until P2 renames the corner. In `locked`, the number and its unit stay on one line.

## Done when

| Line | How it was checked |
| --- | --- |
| Three wrong answers spread over three dialogs give the wait | `tests/ui/base/gate.test.js`, through the real dialog |
| The question stays the same after closing | the same file |
| Arabic, Hindi and full-width digits pass | the same file (keyboard) and `parental.test.js` |
| Everything fits at 667x375 without scrolling | headless Chromium at 320x568, 375x667, 667x375, 568x320 and 1024x768, all 16 languages, also with the longest lines: no scrolling, nothing under the close button, keys at least 44 px |
| `npm run verify` and `npm run e2e` | green; the browser test was run here in its four parts |

**The keyboard on iOS** (the question from `fix-CS2.md`): the dialog holds no `input`, `textarea` or `contenteditable`, checked by a test and in the browser, so there is nothing to open a keyboard for.

Also changed outside the package's list: the sum's answer in `tests/app/menus.test.js`, and one type comment in `ui/base/icons.js`.

## Not checked

- Safari and a real device.
- A screen reader. The answer box is named by the question (`aria-labelledby`).
- A real Arabic or Japanese keyboard.

## For Pocket Forts

Read in its code at `2243859`, not run:

- It asks a new question each time the sum is opened. Keeping the open one, as here, is a few lines.
- Its keyboard handling accepts only `0-9`; `toAsciiDigits` here would add the other digits.
- Enter counts there only when nothing has the focus, so after a click on a key it may press that key again (inferred). Here the focus goes back to the answer box after a click.
