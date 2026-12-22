# Fix ST-S3: one family (name, loading, icon, launch images, error screens)

Status: done

Findings 4, 11 and 12 of `docs/audit/start-screen.md` and findings 6 and 7 of `docs/audit/pwa.md`, in `f033dcc`. Finding 10 of `pwa.md` (pictures in the install window) is left for last.

## What changed

- **One drawing.** `tools/brand/art.mjs` holds Pip's head with his scarf (Pocket Forts' `pip-fox`), the wind-up key and the colours. `npm run images` writes `favicon.svg`, the five icons, 48 launch images and the drawings in `index.html` from it. To change the icon: change that file and run that command.
- **Icon:** Pip from the front with the key above his head, on mint, ink `#173f45`. The manifest id is unchanged (`/pips-wind-ups/`).
- **Name:** “PIP’S” over “WIND-UPS” as outlines of Bricolage Grotesque at 800 (the font's heaviest; the audit said 850), with the yellow line. On the start screen the key stands beside it; the heading keeps its words for a screen reader.
- **Loading:** Pip under a turning key, and the name. It fades out in 0.3 s. With calm motion or "reduce motion" nothing turns and nothing fades.
- **Launch images:** pictures of that loading screen for 24 iPhone and iPad screens, upright and on their side, with both screens of the iPhone Duo. They are not stored for playing offline.
- **Error screens:** Pip with his key above "cannot start", "lost the picture", "needs an update" and "could not load". No new text.

## Page weight

| | Before | After |
| --- | --- | --- |
| `index.html` | 1.9 KB | 16.2 KB |
| the same, compressed | 0.9 KB | 3.5 KB |

The drawings, the loading screen and its styles add 4.7 KB. The other 9.6 KB are the 48 links to the launch images, which the audit's limit of 6 KB did not count; compressed, the whole page grows by 2.6 KB. The launch images take 3.7 MB in the repository and on the server. A device fetches only its own, when the game is put on it.

## Done when

| Line | How it was checked |
| --- | --- |
| Loading, start and icon next to Pocket Forts' are one series | A picture of both games side by side, shown to the owner. **The owner has not judged it yet** |
| The name looks the same in all 16 languages | It is outlines. The start screen in 16 languages at 320x568, 375x667, 667x375, 844x390, 768x1024, 1024x768 and 568x320 on a first visit: no overlap, nothing outside the screen, no scrolling |
| Pip keeps his room | His area on a first visit is 219 px at 320x568 (was 214) and 299 px at 375x667 (was 293) |
| Still with "reduce motion" | The launch images are taken that way; the rule is in `index.html` |
| `index.html` grows by less than 6 kB | See the table above |
| One command remakes every image | `npm run images` |
| The maskable icon keeps ears and key inside the middle 80% | Looked at cut to a circle |
| Launch images are not in `sw.js` | `tests/tooling/brand.test.js` and the built `sw.js` |
| `npm run verify`, `npm run e2e` | green; the browser test was run here in its four parts |

## Not checked

- Safari, iOS and a real device: whether each launch image fits, and whether it passes into the loading screen without a jump. The sizes of the iPhone Duo come from Apple's screenshot sizes for the App Store (466x678 and 669x951 at 3x, the scale assumed), not from a device.
- Android: the maskable icon on a real launcher.
- An installed copy may keep the old icon; on iOS probably until the game is added again.
- What a child makes of the icon.

## Outside the two packages' files

`src/main.js` (one line: the loading screen fades), `src/ui/home/start.js` (the heading), `src/ui/base/notice.js`, `brand.js`, `brand.css`, `package.json` (the `images` script), `vite.config.js` (`globIgnores`). `home.css` is untouched.

## For others

- `render/scene/extras/plates.js` still has the old ink `#1c2b4a` (graphics).
- **PWA-4, finding 10:** the install window's screenshots are still to make, after the design and graphics work.

## Would also suit Pocket Forts

Read from its code; its screens were only photographed.

- Pip on its app icon has no scarf, while its loading screen shows one.
- Launch images for both screens of the iPhone Duo (`tools/make_icons.py`, `SPLASH`).
- Launch images that are pictures of the loading screen: its own show the icon on flat ink, without the name and the bar that follow.
