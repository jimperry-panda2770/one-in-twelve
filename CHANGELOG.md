# Changelog

What changed in each version, for developers. People using the app see the notes in `version.js` instead.
The newest version is first, and must match `version` in `version.js`. The checks fail if it doesn't.

Use these headings when they apply: Added, Changed, Fixed, Removed, Security, **Saved data** (any change to what is stored, and how it is upgraded).

## [1.3.0] - 2027-01-01

### Added
- The standards check from PWA-Template 1.5.2 (`npm run check:standards`), with this app's answers in `scripts/standards-here.json`. It warns and never stops a merge.
- `npm run check:setup`, which reads this repository's settings on GitHub.
- The template's tests for walkthroughs, short messages, theme colors and checkboxes.

### Changed
- Shared kit 2.3.1, from 2.2.1. Every kit file is the template's, unchanged.
- **Show me around** uses `Kit.walk()`. The five steps have the same words.
- `APP.above` keeps short messages above the hint buttons.
- Skills, the workflow, the pull request form and the documents match PWA-Template 1.5.2.

### Saved data
- No change.

## [1.2.0] - 2026-12-31

### Added
- The speech bubble in the top bar during a game and Word Match.
- **Slide the letters down in Cascade** in Game settings. Until it's changed, it follows the device's animation setting. A message says so once when letters don't slide.

### Changed
- Letters fall with the Web Animations API, in about 0.5 to 0.9 seconds, after the found letters shrink away in 0.2 seconds. The clock and the planning ahead wait until they land. A letter can be tapped while it falls.
- Feedback names the hidden word by its number in the list, not the word itself.
- The feedback picture leaves out the Paused sheet and shows the game behind it.

### Fixed
- Back closed the Paused sheet and returned to the game, so it could never leave. It now goes home and keeps the place.
- The grid moved when the hint buttons changed to **Next word**, and when a long meaning showed. Both rows now keep their height.

### Saved data
- No change to the game's own shape. Two small settings are kept beside the color and text size choices: `slide` and `slidetold`.

## [1.1.0] - 2026-12-31

### Added
- Feedback and voting, through the App Feedback script. The game is on its list of apps.
- Tests run with feedback off, and turn it on with a small server on the same computer, so no test can reach the real address. One test checks the real settings.

### Security
- Two outside addresses, `script.google.com` and `script.googleusercontent.com`, in `hosts` and in the policy. Nothing goes to them until someone sends feedback, or opens or sends votes.

### Saved data
- No change to the game's own shape. The kit keeps unsent feedback, and a random number that goes only with votes.

## [1.0.0] - 2026-12-30

The first version, made from PWA-Template 1.3.1 with shared kit 2.2.1.

### Added
- `engine.js`: the 12 lines, the grid maker, scoring, word order and Word Match. It never touches the screen or storage.
- `words.js`: 500 words with meanings, in three groups. `known.js`: a Bloom filter that knows about 12,700 words, so a second word never hides in a grid.
- `cascade.js`: plans Cascade and Round Cascade 16 words ahead, so exactly one word hides in the grid each time the letters fall.
- `sounds.js`: three sounds made by the device. No sound files.
- Round, Round Cascade, Cascade, Infinite and Relaxed, three levels, letter and meaning hints, Show me, My words and Word Match.
- Themes Lagoon, Meadow, Sunset and Fantastic.

### Saved data
- Shape 1: choices, found words, words already used, best results, and the game being played. There is nothing older to upgrade.
- `tests/unit/example-model.js` keeps the template's upgrade tests working until this game has an upgrade of its own.
