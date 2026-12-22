# Research and measurements

Read on 2026-12-21. "Measured" means run here; everything else has a source.

More on how other games keep hundreds of levels varied, and what that means for ours: [research/level-variety.md](research/level-variety.md) (2026-12-22).

What can make the picture better without costing frames on old iPads, tried out and measured: [research/visual-upgrade.md](research/visual-upgrade.md) (2026-12-22, five of six chosen, build packages inside).

What helps a child of 7 to think and enjoy it, how much thinking our levels ask, and six proposals: [research/kids-fun.md](research/kids-fun.md) (2026-12-22). All six were chosen; the packages are in [fun-plan.md](fun-plan.md). Section 11: when a reward is worth something, and the choice for far fewer of them (2026-12-22).

Which music fits the rooms, eight generated tracks compared with our own engine, how the browser can make our instruments sound richer, what makes a looping tune flow, and the packages to build it: [research/background-music.md](research/background-music.md) (2026-12-22; the new instruments are built, the themes with a tune are not).

## Similar games

- [Parking Jam 3D](https://apps.apple.com/gb/app/id1498229533?l=en-gb) and [Unpuzzle](https://apps.apple.com/us/app/id1596319487) use the same tap-to-leave idea. Both are rated 13+, show ads and list data used for tracking. Reviews complain about constant ads, long stretches without challenge, near-identical levels, cars that stop halfway, small targets on phones and a missing undo. Our answers: no ads, a checked difficulty per level, no duplicate layouts, large tiles and unlimited undo.
- [Windup Wizards](https://pandaqi.itch.io/windup-wizards) is a puzzle game with wind-up figures and another mechanic: you steer a gust of wind past keys. Its maker reports that players quit when rules were not explained clearly, while a player asked for smaller, wordless steps. We introduce one idea at a time and point with a hand.
- A quick search found no game with our combination of clearing a mat and waking sleepers. That is not a trademark check.

## Children of about 7

- In [a study with the Tower of London puzzle](https://pmc.ncbi.nlm.nih.gov/articles/PMC3842368), most six-year-olds solved three-move problems that needed one step of looking ahead. So early dead ends lie one step away, and later ones at most a few. The study does not cover seven-year-olds.
- [Nielsen Norman Group](https://www.nngroup.com/articles/children-ux-physical-development/) recommends touch targets of 2 cm for young children and says tapping works well at this age, while precise dragging does not. Five columns on a phone cannot reach 2 cm. That is why a wrong tap is harmless or can be undone, and why early mats have four columns.

## Technology

- [WebKit](https://webkit.org/?p=10218) removes a site's stored data after seven days of Safari use without a visit. A home-screen app has its own counter.
- [The manifest id](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id) is resolved against the origin of the start address, which matters because two games share one origin.
- Versions in Pocket Forts, which build together: three 0.187.0, vite 8.4.4, vite-plugin-pwa 2.0.0, oxlint 1.98.0, fallow 3.59.0. Three 0.188.0 exists; stay on 0.187 because the toon light changes Three's own shader code.

## Measured

**Rules** (`node docs/reference/check.mjs`, plus a random search):

| Check | Result |
| --- | --- |
| Example level, random tapping | 50.0% exactly, compared with 100% without sleepers |
| Reference rules against the example's own code | 2,340 taps compared, no differences |
| Does the order in which woken toys leave matter? | 54,949 random taps, never |
| Time to solve a level of up to 14 toys | 0.01-0.06 ms on average, 82 ms at worst, on a server. Not measured on a phone |
| Layouts found in 25 seconds inside the room's range | Bathroom 14,772, kitchen 2,707, garden 1,097, attic 7,341 |

**The example level in a browser** (Chromium, 13 toys, highest detail):

| Screen | Tile width x height | Draw calls | Triangles |
| --- | --- | --- | --- |
| 320x568 | 42 x 35 px | 242 | 243,000 |
| 375x667 | 56 x 47 px | 242 | 243,000 |
| 390x750 | 67 x 56 px | 236 | 239,000 |
| 768x1024 | 100 x 84 px | 238 | 241,000 |
| 1024x768 | 69 x 58 px | 242 | 243,000 |

**The finished game** (production build, headless Chromium with a software renderer, 1024x768, the frame at the start of a level, shadow and ink passes included). Measured again on 2026-12-22 with all 200 levels, on the 56 levels with 12 toys or more, two boxes or a mat with six or more holes:

| Quality | Most draw calls (budget) | Most triangles (budget) | With 40 levels, before the visual upgrade |
| --- | --- | --- | --- |
| High | 47, level 40 (80) | 111,570, level 200 (200,000) | 43 and 98,028 |
| Balanced | 46, level 40 (60) | 73,940, level 200 (100,000) | 42 and 65,720 |
| Battery saver | 23, level 40 (40) | 20,578, level 192 (40,000) | 20 and 19,196 |

The fullest levels have 14 toys. `tests/render/toys/budget.test.js` covers 16. Frame rate was not measured.

**Download** with 200 levels: the game's script is 197 KB compressed, Three.js 146 KB, the styles 10 KB, and everything kept for playing without internet is 1.3 MB (limit 1.5 MB). The 200 levels as data are 10.6 KB compressed (2.6 KB for the first 40).

**Opening a level**, processor slowed four times, 375x667, longest block over three runs: level 24 101 to 212 ms, level 40 242 to 363 ms, levels 80, 134, 144 and 200 93 to 151 ms. The new pages block no longer than the first.

Smallest tile of a full 5x7 mat on a phone on its side (667x375): 44 x 36 px; before the buttons moved to the sides it was 26 x 22 px.

## Not proven yet

- That a child understands the sleepers. No child has played it.
- That "random tapping wins" matches what children find hard.
- Frame rate, battery use and touch on a real phone or an iPad Air 2.
- Whether it sounds pleasant, on a small speaker too. Nobody has listened.
- The translations. No native speaker has read the fourteen besides Dutch and English.
