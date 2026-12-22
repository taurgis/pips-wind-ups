# Audit: the legal side

Pip's Wind-Ups at `33923c1` on `develop`, and Pip's Pocket Forts at `f685ff0`. Checked on 2026-12-22. No game code, text or licence file was changed.

This is research by an AI, not legal advice. "Owner" marks a choice only the owner can make, "lawyer" a question this audit cannot settle. The check of names, trademarks and likeness to other games went to the owner and is not in this public file.

## In short

**Wind-Ups has no urgent legal problem that this audit could find.** It is free, has no ads, shop or accounts, sends no crash reports today, and its licence papers are right for what is in the build. Its papers are not complete yet: there is no privacy statement, the default branch shows no licence, and one sentence about privacy is not always true.

**Since the audit** (2026-12-22): that sentence holds now, because reading aloud no longer uses an online voice (LEG-2, `dc5d75f`). The README and `LICENSE` are complete (LEG-3, `ccbb1e3`). The privacy statement is there since LEG-1 (`dc4909a`), as is Pocket Forts' (its `55a90ab`); the default branch is decided (finding 5).

**Pocket Forts has one point to fix now.** Its live version can send crash reports to Sentry in the United States. The text an adult reads before saying yes is wrong on two points and leaves out what the GDPR asks for.

| # | Point | Game | Kind | Urgency |
| --- | --- | --- | --- | --- |
| 1 | Crash reports: wrong promise, no complete privacy information | Forts | Required | Now |
| 2 | Crash reports may not start before the conditions below are met | Wind-Ups | Required, once they are switched on | Before a DSN is added |
| 3 | Reading aloud can use a voice on a server | Both | The privacy text must be true | Soon. Wind-Ups fixed in `dc5d75f`, Forts open |
| 4 | No privacy statement that anyone can open | Both | Forts required, Wind-Ups sensible | Soon. Wind-Ups fixed in `dc4909a`, Forts in `55a90ab` of its repository |
| 5 | The default branch has no licence, and the README does not mention one | Wind-Ups | Sensible | Soon. README fixed in `ccbb1e3`. Default branch: the owner keeps `main` and moves everything there when the work is done |
| 6 | The heading font needs its licence in the same push | Wind-Ups | Required, once the font is added | Done in `f27a056` (DS1) |
| 7 | Old computer-spoken recordings are still in the git history | Forts | Owner | Can wait |
| 8 | An app store asks for more | Both | Required there | Before a store release |

## How it was checked

- Both games were built from source, without a DSN. The packages in each build were read from the source maps and compared with the notices file. `npm run lint:licenses` passes in both.
- The live Forts site was opened once in a browser: no cookies, and every file came from `taurgis.github.io`. Its main script holds a Sentry address in the US region (`ingest.us.sentry.io`). The main script of the live Wind-Ups holds none; that site itself was not opened.
- Laws and guidance were read through a tool that summarises pages, some from stored copies. Follow the links before relying on exact wording.

## 1. Licences

| What | Finding | Status |
| --- | --- | --- |
| Own code | MIT, in `LICENSE` and `package.json` | Right on `develop` |
| Code copied from Forts | MIT, same author. `LICENSE` keeps the Forts copyright line, as MIT asks | Right. Add Wind-Ups to that line. Done in `ccbb1e3`, as a second line beside the Forts one |
| Packages in the build | three.js, Workbox, the PWA helper, Vite's helper, the worker's loader (Apache-2.0); in Forts also Sentry and two fonts | All named with their licence text |
| Packages used only to build | The licence gate allows a fixed list and fails on anything else | Right |
| Notices for the player | Shipped, available offline, linked in the grown-ups corner | Right |

**The default branch.** GitHub shows `main` first. In Wind-Ups `main` holds one README of two lines, so GitHub reports no licence for the repository. A visitor cannot know that the code is MIT. Owner: make `develop` the default branch, or move `main` up.

**The README** has no licence, credits or privacy part. Forts has all three, and says that forks need their own name. Copy that structure.

**Fixed** in `ccbb1e3`: the README on `develop` has privacy, credits and licence parts. `main` is unchanged.

**Decided** by the owner on 2026-12-22: `main` stays the default branch, and everything is pushed there when the work is done. Until then GitHub shows no licence. The deploy workflow runs on `develop` only, so whoever does that push has to check it and the `github-pages` environment for `main`.

**Code written with AI.** Most commits in both repositories come from AI tools. The European Parliament's research service describes [how unsettled protection of AI-generated work is](https://www.europarl.europa.eu/thinktank/en/document/EPRS%5FBRI%282025%29782585). In practice others may be free to copy some parts anyway. MIT allows that already, so nothing needs doing. It matters only if the games are ever sold.

## 2. Fonts, sound, pictures

| What | Where it comes from | Status |
| --- | --- | --- |
| Models, rooms, textures, icons | Drawn by the game's code, or simple drawings in the repository. No image was downloaded according to the code and the git history | No problem found |
| Music | Played by code, no recordings. The tunes of six themes come from tracks generated with Google Flow Music (AI), arranged with software and by AI (`src/audio/music/tunes.js`, added 2026-12-22 by MU-1); the garden's is composed by code. Before that, no melody was written out | No problem found. The tracks were made on a paid plan that lists commercial use. The README and the notices name the AI origin and claim no rights in the tunes: see [background-music.md](../research/background-music.md) |
| Effects and Pip's voice | Made by code | No problem found |
| Reading aloud | The voice of the player's device, live. Nothing is recorded or shipped | No licence question; see section 3 for privacy |
| Font in Wind-Ups today | The device's own for running text; since `f27a056`, Bricolage Grotesque (Latin and extended Latin files) for headings, numbers and large buttons | Named with its licence in the notices |

"No problem found" rests on the code, its comments and the history. No reverse image or melody search was done.

**The heading font from Forts** (Bricolage Grotesque, proposed in `design.md`) is under the SIL Open Font License 1.1. It may be bundled and cut down to fewer characters. Its copyright line reserves no font name, so a smaller version may keep the name. In the same push, `public/THIRD_PARTY_NOTICES.txt` needs the font's copyright line and licence text, and its opening line "It uses system fonts" has to change. The licence gate already looks for font files and fails when the section is missing. **Done** in `f27a056` (DS1): the section is there and the opening line is changed.

## 3. Privacy

### What really happens

| Moment | What leaves the device | Who sees it |
| --- | --- | --- |
| Opening or updating the game | The IP address, as with every site | GitHub: ["the visitor's IP address is logged and stored for security purposes"](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). The owner does not get it |
| Playing | Nothing. Progress is in `localStorage` | Nobody |
| Reading aloud | Usually nothing. With a remote voice, the sentence that is read | The browser's voice service |
| Crash reports, only after an adult's yes | Error message, place in the code, version, and the connection | Sentry. In Forts also a rough country and city |

### Crash reports

An IP address is personal data, and the owner decides why reports are collected. So the owner is the controller and Sentry the processor. The exception for purely personal use does not help: the EU court refused it for [a page anyone on the internet can open](https://www.thomashelbing.com/en/wissen/dsgvo-hub/rechtsprechung/1.4.43-eugh-lindqvist).

[Article 13 GDPR](https://www.legislation.gov.uk/eur/2016/679/article/13/adopted) then asks for this at the moment of the choice: who is responsible and how to reach them, the purpose and legal basis, who receives the data, transfer outside the EU and its safeguard, how long it is kept, the rights of the person, withdrawing consent, and the right to complain to the supervisor.

The Belgian and Spanish supervisors published [recommendations for video games](https://www.aepd.es/en/guides/videogames-recommendations-industry.pdf) in June 2026. They want optional sharing with others off by default and precise purposes. Both games follow that with a switch that is off, behind a sum.

**Children.** Where consent is the basis, a parent must give it below the national age: [13 in Belgium](https://childreninthedigitalworld.twobirds.com/home/belgium), [13 to 16 elsewhere in the EU](https://gdprlocal.com/digital-age-of-consent-under-the-gdpr/). The games ask the adult, not the child, in every country. That is the right design. Whether a sum is enough proof that an adult answered is a judgement; for this little data it seems reasonable. The gaps in the sum itself are S1 in `settings-parents.md`.

**Conditions before Wind-Ups gets a DSN:**
1. The privacy statement of section 4 is online. It is built since `dc4909a`; the question after a crash does not link to it yet ([LEG-1 report](../progress/fix-LEG-1.md)).
2. The question after a crash names Sentry and leaves the switch off (S8 in `settings-parents.md`).
3. The Sentry project is in the EU region. [The region is chosen when the organisation is made and cannot be changed later](https://docs.sentry.io/organization/data-storage-location/), so this needs a new organisation. Not required, because a transfer to the US can be lawful, but it is simpler to explain.
4. The owner has accepted Sentry's [data processing addendum](https://sentry.io/legal/dpa/3.0.0/index.md). The version read here (3.0.0) has to be accepted; a newer one exists, so look at the current text.
5. "Prevent Storing of IP Addresses" is on.

### Storage on the device

The rule for cookies also covers local storage, in Belgium through [article 10/2 of the law of 30 July 2018](https://dataprotectionauthority.be/publications/cookie-checklist.pdf). Storage that is strictly necessary for what the user asked for needs no consent. Progress, language and settings fit that. **No cookie banner is needed.** One line in the privacy statement is enough.

### Reading aloud

`pickVoice` in `src/audio/read-aloud.js` prefers a voice on the device, but takes a remote one when there is nothing else. [`localService: false`](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) means a remote service speaks the text. The corner says that something leaves the device "only when you turn crash reports on", and `CLAUDE.md` rule 1 forbids requests to other servers. The sentences hold nothing about the child, so the harm is small, but the promise is not kept. Forts has the same code. Found in the code, not seen on a device.

**Fixed for Wind-Ups** in `dc5d75f`: `pickVoice` drops voices with `localService: false`, and without another one no read-aloud button is offered. The description above is how it was before. Forts is open.

### Outside the EU

| Rule | What it means here |
| --- | --- |
| US, [COPPA](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-312) | Covers foreign sites aimed at American children, but only when run for commercial purposes. Wind-Ups has none that we see. The support link makes Forts less clear: lawyer, only if the US becomes important. A clear privacy statement and no data beyond what the game needs to work is the right position either way |
| UK, [children's code](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/services-covered-by-this-code/) | Covers services that process personal data and are normally paid for in some way. Doubtful for both games. Most of its ideas are already followed: high privacy by default, little data, no nudges |

## 4. What the site must say

**Who is behind it.** Belgian law (article XII.6 of the Code of Economic Law) makes providers of online services show their name, address and contact details. The explanation to the original law says that [private persons whose online activity has no economic return](https://www.dekamer.be/FLWB/Pdf/50/2100/50K2100001.pdf) are not such providers (around page 18). Wind-Ups fits that. It would change with ads, sales or a link to a business.

**The support link in Forts.** It is behind the sum, optional, and gives nothing in return, which is the careful way to do it. It does bring in money, so the exemption above is less certain. Owner: if the money is regular, or the owner is registered as self-employed, ask an accountant whether it must be declared and whether business details must be shown. [Unizo explains where a hobby ends](https://www.unizo.be/starters/advies/moet-ik-starten-als-zelfstandige-voor-een-occasionele-activiteit): regularity counts more than the amount.

**A privacy statement.** Required for Forts while crash reports exist. For Wind-Ups it is sensible now and required with a DSN. It should be a page with its own address, linked from the About part and the README, so that a parent can read it without solving a sum. Contents:

- who is responsible and how to reach them (**owner: name and contact address, not in this file**);
- GitHub hosts the game and logs IP addresses;
- progress stays on the device, and how to erase it;
- reading aloud uses the device's voice;
- crash reports, only where they exist: everything in the list from article 13, with Sentry as receiver, the region, and how long reports are kept. [Sentry keeps errors 30 days on its Developer plan and 90 on the others](https://docs.sentry.io/security-legal-pii/security/data-retention-periods/), so "at most 90 days" is true on every plan;
- the right to complain to the Belgian Data Protection Authority;
- the date of the last change.

**Fixed** for Wind-Ups in `dc4909a` (LEG-1): `privacy.html`, linked from the About part and the README, in all 16 languages. It holds the list above. The owner chose the name and contact address shown on it; they are on that page only. A build without a DSN says nothing about Sentry; with one, the country follows from the address (United States or European Union). Forts has its page since `55a90ab` of its repository.

## 5. Accessibility and product rules

| Rule | Applies now? |
| --- | --- |
| [European Accessibility Act](https://www.taylorwessing.com/en/insights-and-events/insights/2025/03/accessibility-in-the-gaming-industry) | No. Games are not on its list, and nothing is sold. Very small service providers are exempt too. The accessibility work in both games is a choice |
| [Cyber Resilience Act](https://eur-lex.europa.eu/eli/C/2026/6013) | No. The Commission's guidance puts web apps in a browser outside it, and says that accepting donations without a profit motive is not commercial. A store version that earns money can fall under it |
| [New product liability rules](https://cms.law/en/int/publication/the-new-eu-product-liability-directive-eu-2024-2853), for products from 9 December 2026 | Free open-source software outside a commercial activity is excluded. Whether Belgium has finished its own law was not confirmed |
| EU toy safety rules | Not checked: the annex with the exceptions could not be opened |

## 6. If a game goes to an app store

- **Privacy.** Apple wants [a privacy policy link in the store and in the app](https://developer.apple.com/app-store/review/guidelines/). Google [asks for one too](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en) and wants every use of data declared.
- **Crash reports.** Apple's Kids category allows no personal or device data to third parties. Leave Sentry out of a store version.
- **Support link.** Leave it out as well. Apple wants tips to go through its own payment system.
- **Contact details.** A developer who counts as a trader gets [address, phone and e-mail shown in the EU](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-compliance-information). Apple says a hobbyist without commercial plans is unlikely to be one.
- **More than a website.** Apple refuses apps that are only a repackaged site, and copies of other games.
- **Age signals.** Texas has [a law in force](https://www.wiley.law/alert-Key-Developments-With-State-App-Store-Accountability-Acts-as-Texas-Act-Takes-Effect) that makes developers use the store's age data. Other states follow in 2027.
- **Names.** Do a real trademark search first.

## Pocket Forts

### F1. The crash-report text is wrong. Now
Live today. `grownups.crashReportsHelp` promises "code location only: no name, IP, device details or game data" and calls the report anonymous; `about.p1` says "code location only" too. According to its own `docs/research/crash-reports.md`, Sentry receives the connection and keeps a rough country and city, and the error message and version go along. Consent based on a wrong description is weak consent. Missing are the owner's identity and contact, the United States, how long reports are kept, and the rights. `settings-parents.md` found the wrong text earlier.

Until the text is right, the simplest safe step is to remove the repository variable `VITE_SENTRY_DSN` and deploy again. The switch then disappears and nothing is sent. Owner.

### F2. Restoring a backup can turn crash reports on. Now
`sanitize` in `src/platform/store.js` keeps `crashReports: true` from the pasted text. A yes on one device is not a yes on another. Wind-Ups already prevents this (`importSave`).

### F3. Remote voices and privacy statement. Soon
The same as findings 3 and 4 above.

### F4. The documents are behind. Can wait
- The README says four languages in four places; there are sixteen.
- Its privacy part is more honest than the game: it mentions the country and city. Keep that and give the game the same text.
- `copyright-licensing.md` marks the old recordings as done. They are gone from the game, but `public/audio/guide-*.mp3` is still in the public git history. They were made with macOS voices, which Apple's licence allows for ["personal, non-commercial use"](https://apple.com.cn/legal/sla/docs/macOS1012.pdf) (read in an older version). Removing them means rewriting public history. Owner; this audit would leave it and say so in that document.

Licences, notices and the two fonts in Forts are in order as far as the build shows.

## Fix packages

New texts need all 16 languages. Each package updates the documents it makes untrue and marks its finding here with the commit.

### LEG-1: true words and a privacy page (Wind-Ups; findings 3 and 4)
**Done** in `dc4909a` ([report](../progress/fix-LEG-1.md)). The page is not in `public/` as planned but in `tools/privacy/`, because the build leaves out what it does not do.

- **Wait for** SET-P2, which makes the About part. The owner chose on 2026-12-22 to publish a name and contact address and has given them; the thread gets them in its brief.
- **Files:** new `public/privacy.html` (plain, no script needed, works offline), `src/ui/settings/` (the About part and its messages), `vite.config.js` only if the page is missing from the offline files or the worker answers its address with the game, `README.md`, `tests/tooling/`, a browser test.
- **Done when:** the page opens by its own address and offline; the About part and README link to it; it says what the build does, and a build without a DSN says nothing about Sentry; no contact detail was invented.
- **Size** M. **Risk** low.

### LEG-2: only voices on the device (both games; finding 3)
**Done for Wind-Ups** in `dc5d75f` ([report](../progress/fix-LEG2-LEG3.md)). Forts is open. S6 was not done with it.

- **Files here:** `src/audio/read-aloud.js`, `tests/audio/voice.test.js`. In Forts the same two places, by pull request.
- **Change:** drop voices with `localService === false`. When none is left, behave as without a voice.
- **Watch out:** some devices lose reading aloud. S6 in `settings-parents.md` tells the adult why, so do that first or together. SND-3 in `sound.md` also touches reading aloud.
- **Done when:** a test shows that a list with only a remote voice gives no voice.
- **Size** S. **Risk** low.

### LEG-3: papers in the repository (Wind-Ups; finding 5)
**Done** in `ccbb1e3`. The two owner points below are open.

- **Files:** `LICENSE` (add Pip's Wind-Ups to the copyright line, keep the Forts part), `README.md` (credits, licence, name not included, privacy).
- **Owner:** the website field on GitHub. The default branch is decided: see finding 5.
- **Size** S. **Risk** none.

### Inside DS1: the font (finding 6)
`public/THIRD_PARTY_NOTICES.txt` gets the font's section and a new opening line. `npm run lint:licenses` must pass.

### Forts, by pull request in its own thread
1. **F1 and F2:** `src/ui/locales/*.js` (`crashReportsHelp`, `about.p1`, 16 languages; Wind-Ups' `crashHelp` is a good base), `src/platform/store.js`, `src/ui/ui.js` (link), new `public/privacy.html`, `README.md`, `docs/research/crash-reports.md`, tests for the import and the text. The owner has since given what the privacy page needs.
2. **LEG-2** in `src/audio/read-aloud.js`.
3. **F4:** `README.md`, `docs/research/copyright-licensing.md`.

**Order:** Forts 1 first. LEG-2 and LEG-3 at any time when their files are free. LEG-1 after SET-P2.

## Not checked

- The settings of the Sentry project. The owner confirmed on 2026-12-22 that the data processing addendum is accepted; a new organisation needs its own.
- What remote voices really send, on a real device.
- The Belgian law texts themselves: the official database could not be read. The links go to the supervisor, the preparatory documents of parliament and legal publishers.
- Rules of countries other than those named here, although the game is in 16 languages.
- Whether an adult understands the privacy text.
