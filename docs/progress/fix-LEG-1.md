# Fix LEG-1: true words about privacy, and a privacy page

Status: done

Findings 3 and 4 of [the legal audit](../audit/legal.md). Commit `dc4909a`.

## What changed

- **`privacy.html`**, a page without the game around it: <https://taurgis.github.io/pips-wind-ups/privacy.html>. It has the form, the languages and the texts of the page in Pocket Forts.
- **Linked** from the grown-ups corner, part "about this game" (in the language on screen, in a new tab), and from the README.
- **Built from `tools/privacy/`** (one shell, three files of languages, `plugin.mjs`), so that it says what the build does. It is not in `public/`, as the audit planned, because files there are copied as they are. It is in the offline copy of the game.
- The name and contact address that the owner chose for this page are in `tools/privacy/page.html` and nowhere else.

### Where the text differs from Forts

| Forts | Here | Why |
| --- | --- | --- |
| The only thing the game can send is a crash report | Without a DSN: the game sends nothing about you | This build cannot send one |
| The reset button or clearing the site data erases progress, settings and language | "Start over" erases the progress; clearing the site data erases everything, also of other games on this website | "Start over" keeps the settings here, and the two games share an origin |
| Support button | Left out | There is none |
| Crash reports in the United States | United States or European Union, from the DSN | No Sentry project exists yet, and the audit suggests the EU |

A build with a DSN of another kind of host fails, rather than name a country that may be wrong.

The two lines in the About part are unchanged: since LEG-2 they are true.

## Done when

| Line | How it was checked |
| --- | --- |
| The page opens by its own address and offline | `tests/e2e/privacy.e2e.mjs`: opened with the network off, with the worker in charge; it is the page and not the game |
| The About part and README link to it | the same browser test (opens from the corner, in Dutch), `tests/ui/settings/settings.test.js`, `tests/tooling/privacy-page.test.js` |
| It says what the build does; without a DSN nothing about Sentry | `tests/tooling/privacy-page.test.js`, for no DSN, a US and an EU one, in all 16 languages |
| No contact detail was invented | Name and address are the ones the owner gave for this page |
| `npm run verify`, `npm run e2e` | green; the browser test was run in its four parts |

Screenshots at 375x667 and 1024x768, in Dutch and Arabic: the button and the page fit, nothing scrolls sideways.

## Not checked

- Safari, iOS and a real device. In particular where an installed app on iOS opens the page.
- The new sentences (nothing is sent, how to erase) and the region phrases by a native reader. The rest is the Forts text, which no native reader has checked either.
- The developing server answering `privacy.html`.
- Whether a lawyer would be satisfied: this is not legal advice.

## Changes needed in files of others

- **Before a DSN is added** (the conditions in section 3 of the audit still hold):
  - The question after a crash (`src/ui/prompts/`) does not link to the page. Art. 13 asks for the information at the moment of the choice: add the same link there, or let "Send" lead through the About part.
  - The page promises that the IP address is not stored and that there is a data processing agreement: switch on "Prevent Storing of IP Addresses" and accept the addendum in the Sentry organisation used.
  - Add `VITE_SENTRY_DSN` only as an `ingest.us.sentry.io` or `ingest.de.sentry.io` address.
- **Whoever moves `develop` to `main`:** `deploy.yml` runs and deploys on `develop` only; check it and the `github-pages` environment for `main`. The page's address does not change.
- **PWA-3:** the install line is still in `corner-about.js`, below the new button.

## Would also suit Pocket Forts

- A build step that leaves out the crash-report part when there is no DSN: its page speaks of Sentry in a fork or a local build too. Its live site has a DSN, so nothing is wrong there now.
- "Clearing the site data erases everything, also of other games on this website": its text does not warn that Wind-Ups' progress goes too. Likewise check which settings its reset really erases.
