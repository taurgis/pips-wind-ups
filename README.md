# Pip's Wind-Ups

Can you get all toys back into the crate?

A 3D puzzle game for children of about 7. The play mat is full of wind-up toys. Tap one and it drives off the mat and hops into the toy chest, if its road is clear. A toy that drives past a sleeper wakes it up, so the order matters. No ads, no tracking, no accounts, and it plays offline.

**Status:** the foundation is built: the app starts, works offline and has one stand-in level with boxes for toys. The game itself follows in the packages of [docs/plan.md](docs/plan.md).

```bash
npm install
npm run dev      # play while you work
npm run verify   # all checks and the production build
```

| Document | What it answers |
| --- | --- |
| [docs/design.md](docs/design.md) | What the game is: rules, rooms, levels, Pip, screens |
| [docs/architecture.md](docs/architecture.md) | How the code is split, and the contracts between the parts |
| [docs/plan.md](docs/plan.md) | The work packages, their order and what "done" means |
| [docs/lessons.md](docs/lessons.md) | What building Pip's Pocket Forts taught us |
| [docs/research.md](docs/research.md) | Sources, measurements and what is still unproven |
| [docs/reference/](docs/reference/) | Tested reference rules and example levels |
