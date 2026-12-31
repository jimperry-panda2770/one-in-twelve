# Changelog

What changed in each version, for developers. People using the app see the notes in `version.js` instead.
The newest version is first, and must match `version` in `version.js`. The checks fail if it doesn't.

Use these headings when they apply: Added, Changed, Fixed, Removed, Security, **Saved data** (any change to what is stored, and how it is upgraded).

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
