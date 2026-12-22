# LEG-2 and LEG-3: on-device voices, licence and README

Status: done for Wind-Ups. Commits `dc5d75f` (LEG-2) and `ccbb1e3` (LEG-3). The findings are in [the legal audit](../audit/legal.md).

## What changed
- `src/audio/read-aloud.js`: voices with `localService: false` are dropped. The preference for a local voice went with them, so region order alone decides.
- `LICENSE`: a copyright line for Pip's Wind-Ups. The Pocket Forts line is unchanged.
- `README.md`: privacy, credits, licence, and that the name is not part of the licence. No contact details: those are the owner's choice and wait for LEG-1.

## What a child gets with only online voices
Pip's line is in the bubble without the speaker icon, Pip chirps it (unless sound is off), and the hand still points at what to tap. A dead end still glows and points at Step back. The solved card and the tired card have no read-aloud button. Nothing offers speech and then stays silent, with the two exceptions under "Changes needed".

## Done when
- **A list with only a remote voice gives no voice:** `tests/audio/voice.test.js`, for `pickVoice`, for the reader, and for voices that load late (no line is sent and the music comes back).
- **In the built game:** level 1 in Chromium at 375x667 and 1024x768 with a stand-in `speechSynthesis`. Online voice: no speaker icon, a tap on the bubble speaks nothing, the hand shows. Local voice: icon, and the line is spoken.
- **LEG-3:** the files it names have the parts it names. `npm run lint:licenses` passes.
- `npm run verify` and `npm run e2e` are green.

## Not checked
- A real device: which voices iOS, Android, Windows or ChromeOS mark as online, and how many children lose reading aloud.
- When the voice list is still empty at a tap, a silent utterance of one space is still spoken to unlock speech on iOS. It holds no game text, but a browser whose default voice is online might contact its service for it.

## Changes needed in files of others
- **SET-P2 (S6):** the Read aloud setting still says On when there is no usable voice. This change makes that happen on more devices.
- **SND-3 or a `src/ui/play/` owner:** without a voice the bubble is still a button titled "Read aloud" that does nothing when tapped. It could replay Pip's chirps. Also, the speaker icon is only updated when the screen redraws, so it can linger if the voices arrive after the first line.
- **Owner:** make `develop` the default branch (GitHub then shows the licence), and fill the repository's website field.

## Would also suit Pocket Forts
- The same filter in its `src/audio/read-aloud.js`, with the test, by pull request (LEG-2 there). Its settings already grey out read-aloud without a voice.
- The README sentence on reading aloud.
