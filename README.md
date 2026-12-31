# One in Twelve

A word game. One five-letter word is hiding in a 5 by 5 grid of letters, on one of 12 lines: five across, five down and two diagonals. It opens in a browser, installs to the Home Screen and works without a signal.

- **Round:** ten words and up to five stars. **Round Cascade** and **Cascade:** found words leave, letters fall, and the next word appears. **Infinite:** a new grid each time, until you stop. **Relaxed:** no clock and no stars.
- **Easy, Medium and Hard** use more words each time. On Hard, words can also run backwards.
- **Hints** show one letter at a time, or what the word means.
- **My words** keeps every word with its meaning, and **Word Match** asks which word fits a meaning.

Made from [PWA-Template](https://github.com/jimperry-panda2770/PWA-Template). It is plain HTML, CSS and JavaScript. There is nothing to build.

## Try it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and Git.

```bash
npm ci            # installs the testing tools, once
npm start         # shows the app at http://localhost:8080/one-in-twelve/
npm run checks    # quick checks, in about ten seconds
npx playwright install chromium                  # downloads the test browser, once
npm test          # everything, in several minutes
```

## Supported browsers

**Chromium is the only supported browser engine, and the only one the automated tests use.** That means Chrome and Edge on Android phones and computers.

Firefox and Safari may work, but nothing is promised, and they aren't tested. **This includes iPhones and iPads:** browsers there normally use Safari's engine, even when the app is called Chrome. See [Which phones and browsers](docs/architecture.md#which-phones-and-browsers).

## What happens by itself, and what doesn't

| By itself | A person has to |
| --- | --- |
| Checks run on every pull request | Read the change and decide to merge |
| Failed checks show a red X | Turn on the rule that stops a merge when they fail |
| Dependabot suggests newer testing tools each month | Review and merge its pull requests |
| Phones find a new version once it is online | Merge, and turn on GitHub Pages for each app |
| An update waits for a yes | Tap **Update now** |

Nothing here merges, publishes or changes settings by itself.

## Files

```text
index.html  app.js  styles.css               the screens and colors
engine.js                                    the rules: grids, score, which word is next
words.js                                     500 words and their meanings, in three groups
known.js                                     knows other real words, so none hides in a grid by accident
cascade.js                                   plans the falling letters a few words ahead
sounds.js                                    three short sounds
model.js                                     what is saved, and how it is checked
version.js  CHANGELOG.md  checks.js          the version, what changed, what testers try
data.js  sw.js                               safe saving, offline use and updates
kit.js and the other kit files               shared by all our apps: never edited here. See docs/kit.md
scripts/  tests/  docs/  .claude/  .github/  checks, tests and instructions, never downloaded by people
```

## Changing the words

Edit `words.js`: one line for each word, `word|What it means`. Then run `npm run test:unit`. It checks that each word has five letters, isn't another word backwards, and has a short meaning that doesn't give it away. If the number of words changes, change it in `tests/unit/words.test.js` too, and in the tests that say "of 500".

## Privacy

Words, results and settings stay on the device. There is no account, advertising or tracking. Feedback and votes are sent only when someone sends them, without a name or email. A random number goes with votes, so each phone counts once.

## Credits

Made by Jim Perry and Claude, an AI made by Anthropic. Grids are checked with An Array Of English Words by Zeke Sikelianos, under the MIT License (`words-license.txt`). The letters are Lexend, by The Lexend Project Authors, under the SIL Open Font License (`fonts-license.txt`). QR codes are drawn with QR Code Generator by Kazuhiko Arase, under the MIT License. The read aloud icon is by Microsoft, from Fluent System Icons, under the MIT License.

No license has been chosen for this repository. Others can read it, but haven't been given permission to reuse it.
