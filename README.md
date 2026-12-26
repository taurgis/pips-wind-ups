# Pip's Wind-Ups

Can you get all toys back into the crate?

A 3D puzzle game for children of about 7. The play mat is full of wind-up toys. Tap one and it drives off the mat and hops into the toy chest, if its road is clear. A toy that drives past a sleeper wakes it up, so the order matters. No ads, no tracking, no accounts, and it plays offline.

| Start | A level | The shelf |
| --- | --- | --- |
| ![The start screen with Pip and the Play button](docs/screenshots/start.jpg) | ![A level in the garden, where friends are tied with a ribbon](docs/screenshots/level.jpg) | ![The shelf with the toys of tidied rooms and clever moments](docs/screenshots/shelf.jpg) |

**Status:** all 200 levels, twenty-five sets of eight in ten rooms, in 16 languages, online at <https://taurgis.github.io/pips-wind-ups/> and offline after one visit. Still unproven: how it runs on a real iPhone or iPad, how it sounds, what a child makes of it ([docs/playtest.md](docs/playtest.md)) and whether the translations read well. [docs/progress/final.md](docs/progress/final.md) lists what was checked.

```bash
npm install
npm run dev      # play while you work
npm run verify   # all checks and the production build
npm run e2e      # play a choice of levels in a browser (PIP_ALL=true: all of them); once: npx playwright install chromium
npm run images   # redraw the icons and take the screenshots again
```

| Document | What it answers |
| --- | --- |
| [docs/how-to.md](docs/how-to.md) | Which files and tests to touch for a level, toy, room, text, setting or dialog |
| [docs/design.md](docs/design.md) | What the game is: rules, rooms, levels, Pip, screens |
| [docs/architecture.md](docs/architecture.md) | How the code is split, and the contracts between the parts |
| [docs/plan.md](docs/plan.md), [level-plan.md](docs/level-plan.md), [fun-plan.md](docs/fun-plan.md), [progress/](docs/progress/) | The record of how it was built |
| [docs/lessons.md](docs/lessons.md) | What building Pip's Pocket Forts taught us |
| [docs/playtest.md](docs/playtest.md) | How an adult watches a child play it |
| [docs/research.md](docs/research.md) | Sources, measurements and what is still unproven |
| [docs/reference/](docs/reference/) | Tested reference rules and example levels |

## Privacy

No ads, tracking, analytics, accounts or purchases.

The full [privacy page](https://taurgis.github.io/pips-wind-ups/privacy.html) says who is responsible and what leaves the device, in all 16 languages. It is put together from [`tools/privacy/`](tools/privacy/) when the game is built, and says only what that build does. It is also linked from the grown-ups corner.

- **On your device.** Progress, language and settings stay in the browser's `localStorage`. Clearing the site's data erases them.
- **The website.** The game is served by GitHub Pages, and GitHub [logs the visitor's IP address](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) as it does for every site it hosts.
- **Reading aloud** only uses a voice that runs on the device itself, never an online one. A device without such a voice for the language shows no read-aloud button; Pip's sounds and the pointing hand still work. With the game's sound off nothing is read aloud either; a tap on Pip's bubble then offers to put the sound on.
- **Crash reports** exist only in a build made with a Sentry address (`VITE_SENTRY_DSN`). Forks and local builds have none. Such a build sends nothing until an adult turns reports on in the grown-ups corner; then Sentry receives what went wrong, where in the code and which version, never names or progress. Sentry sees the internet connection, as any website does ([`src/platform/crash-reports.js`](src/platform/crash-reports.js)).

## Credits

The 3D models, rooms, textures, icons and sound effects are made by the game's own code and tools. The tunes of several music themes come from tracks generated with Google Flow Music (AI). They were arranged for this game with software and by AI. We claim no rights in the tunes themselves. The game plays them with its own code; there are no recordings. Headings and large buttons use the font [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) (SIL Open Font License 1.1). Parts of the code come from [Pip's Pocket Forts](https://github.com/taurgis/pips-pocket-forts), by the same author. The open-source software in the game is listed with its licences in [`public/THIRD_PARTY_NOTICES.txt`](public/THIRD_PARTY_NOTICES.txt), also linked from the grown-ups corner.

## Licence

The code of Pip's Wind-Ups is released under the [MIT License](LICENSE). The name "Pip's Wind-Ups" is not covered by that licence; please give a fork its own name, and its own privacy page: the one here names the person responsible for this site. Third-party software keeps its own licences (see Credits).
