# Pip's Wind-Ups

Can you get all toys back into the crate?

A 3D puzzle game for children of about 7. The play mat is full of wind-up toys. Tap one and it drives off the mat and hops into the toy chest, if its road is clear. A toy that drives past a sleeper wakes it up, so the order matters. No ads, no tracking, no accounts, and it plays offline.

| Start | A level | The shelf |
| --- | --- | --- |
| ![The start screen with Pip and the Play button](docs/screenshots/start.jpg) | ![A level in the garden, where friends are tied with a ribbon](docs/screenshots/level.jpg) | ![The shelf with all forty toys](docs/screenshots/shelf.jpg) |

**Status:** all 40 levels in five rooms, in 16 languages, online at <https://taurgis.github.io/pips-wind-ups/> and offline after one visit. Still unproven: how it runs on a real iPhone or iPad, how it sounds, what a child makes of it ([docs/playtest.md](docs/playtest.md)) and whether the translations read well. [docs/progress/D2.md](docs/progress/D2.md) lists what was checked.

```bash
npm install
npm run dev      # play while you work
npm run verify   # all checks and the production build
npm run e2e      # play the whole game in a browser; once: npx playwright install chromium
```

| Document | What it answers |
| --- | --- |
| [docs/design.md](docs/design.md) | What the game is: rules, rooms, levels, Pip, screens |
| [docs/architecture.md](docs/architecture.md) | How the code is split, and the contracts between the parts |
| [docs/plan.md](docs/plan.md) | The work packages, their order and what "done" means |
| [docs/lessons.md](docs/lessons.md) | What building Pip's Pocket Forts taught us |
| [docs/playtest.md](docs/playtest.md) | How an adult watches a child play it |
| [docs/research.md](docs/research.md) | Sources, measurements and what is still unproven |
| [docs/reference/](docs/reference/) | Tested reference rules and example levels |
