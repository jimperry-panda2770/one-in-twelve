# PWA Template

The standard starting point for Jim Perry's Progressive Web Apps (PWAs): apps that open in a browser, install to the Home Screen and work without a signal.

It holds a small working app, the checks that keep it safe, and instructions for people and for Claude. The app is plain HTML, CSS and JavaScript. There is nothing to build, and the testing tools never reach the people using it.

## Start here

| I want to | Read |
| --- | --- |
| Make a new app | [Getting started](docs/getting-started.md) |
| Understand how the app works, and what I can remove | [Architecture](docs/architecture.md) |
| Work with Claude | [Working with Claude](docs/working-with-claude.md) |
| Make a change, or settle a conflict | [Branches and conflicts](docs/branches-and-conflicts.md) |
| Test | [Testing](docs/testing.md) |
| Keep people's information safe | [Security and data](docs/security-and-data.md) |
| Put an app online, or update it | [Deployment](docs/deployment.md) |
| Fix a bad release | [Recovery](docs/recovery.md) |
| Choose a version number | [Versioning](docs/versioning.md) |
| Improve this template, or bring improvements to an existing app | [Maintenance](docs/maintenance.md) |
| Look up the shared kit and its settings | [The shared kit](docs/kit.md) |
| Move a live app to the shared kit | [Moving to the kit](docs/moving-to-the-kit.md) |

## Try it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and Git.

```bash
npm ci            # installs the testing tools, once
npm start         # shows the app at http://localhost:8080/PWA-Template/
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
index.html  app.js  model.js  styles.css     the example app: replace these
version.js  CHANGELOG.md                     the version, and what changed
manifest.webmanifest  icon-*.png             the name and icon on the Home Screen
data.js  sw.js                               safe saving, offline use and updates
kit.js  kit.css  working.js  working.css     the shared kit: never edited inside an app
saves.js  beta.js  snapshot.js               also in the kit: simple saving, tester checklist, a picture for feedback
back.js  back.css  vote.js  vote.css         also in the kit: the Back button, voting on ideas
theme.js  checks.js  qrcode.js               optional: colors, tester lists, QR code
optional/idb-store.js                        optional: IndexedDB, for photos and large amounts
scripts/  tests/                             checks and tests, never downloaded by people
docs/  CLAUDE.md  .claude/  .github/         instructions, Claude's skills, GitHub setup
```

## Privacy

The starter app keeps everything on the device. It has no account, advertising or tracking. Feedback is off until an address is set.

## Credits

Made by Jim Perry and Claude, an AI made by Anthropic. QR codes are drawn with QR Code Generator by Kazuhiko Arase, under the MIT License. The read aloud icon is by Microsoft, from Fluent System Icons, under the MIT License.

No license has been chosen for this repository. Others can read it, but haven't been given permission to reuse it.
