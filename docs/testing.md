# Testing

## The commands

| Command | What it checks | Time |
| --- | --- | --- |
| `npm run check:syntax` | Every JavaScript and JSON file can be read | Seconds |
| `npm run lint` | Common code mistakes and unsafe habits (ESLint) | Seconds |
| `npm run check:pwa` | Manifest, icons, offline list, links, version, security policy | Seconds |
| `npm run check:kit` | The shared kit wasn't changed inside this app | Seconds |
| `npm run check:standards` | Which of our standards this app doesn't have yet. It only warns. See [Standards](standards.md) | Seconds |
| `npm run check:production` | Secrets, leftovers, size, template names | Seconds |
| `npm run check:setup` | The rules on `main` and the security settings on GitHub. It isn't part of `npm run checks`, because it needs a signed-in `gh` | Seconds |
| `npm run test:unit` | Saving, upgrades and backups, and that the checks themselves work | Seconds |
| `npm run checks` | All of the above, except `check:setup` | About ten seconds |
| `npm run test:browser` | Browser tests in Chromium, at computer and phone sizes | A few minutes |
| `npm test` | Everything | A few minutes |

Run one file with `npx playwright test data`. Watch it happen with `npx playwright test data --headed --project=chromium`. After a failure, `npx playwright show-report` shows pictures and steps if you ran it with `--reporter=html`.

There is no build, so "production build" means: serve the real files in a folder the way GitHub Pages does, open the app, then open it again without a signal. Every browser test runs that way, at an address like `/example-app/`. Nothing is served at the top address, so an app that only works there fails.

## What the browser tests cover

| File | Covers |
| --- | --- |
| `app.spec.js` | Using the app, help, walkthrough, colors, keyboard, touch |
| `data.spec.js` | Old lists upgraded, damage, backups, two windows, full storage |
| `kit.spec.js`, `working.spec.js`, `saves.spec.js` | The shared kit and its settings, feedback, read aloud, tester checklist |
| `feedback.spec.js`, `back.spec.js` | Feedback on top of any screen, the stars, the picture, voting, and the phone's Back button |
| `idb.spec.js` | The optional IndexedDB file |
| `layout.spec.js` | Five screen sizes, largest text, accessibility in each theme |
| `offline.spec.js` | Offline files, reloading without a signal, whether it can be installed |
| `update.spec.js` | Updates that wait, fail, change saved information, or meet other windows |

## Which browser

The tests run in **Chromium**, the engine inside Chrome and Edge. It is the only engine our apps support. Each test runs twice: at a computer's size (`chromium`) and at a phone's size with touch (`phone`).

Firefox and Safari aren't tested, so they may break without anyone noticing. That includes every iPhone and iPad. If someone in the family uses an app there, try it by hand before a release.

## For a new app

Tests about the example list have to be replaced: `app.spec.js`, `tests/unit/samples.js`, and the parts of the data, offline, update and layout tests that mention "My list" or its items. Keep the idea of each test. `tests/browser/site.js` helps: `site.open()` starts the app, `site.publish('1.1.0')` releases a pretend update, and `site.broken.add('app.js')` makes a download fail.

## What automatic tests can't show

Try these on a real phone before the first release, and after changing `sw.js`, the manifest or icons:

- [ ] Android, Chrome: install it, and open it from its icon in airplane mode
- [ ] Computer, Chrome or Edge: install it, and open it from its icon
- [ ] Optional, if anyone uses an iPhone (not supported): Safari, **Add to Home Screen**, and open it from its icon in airplane mode
- [ ] The icon isn't cut off, and the name fits under it
- [ ] Publish a small update: the message shows, **Later** and **Update now** both work, and saved information is still there
- [ ] Save a backup file, and bring it back on another phone
- [ ] Read aloud, with TalkBack turned on as well
- [ ] The phone's own largest text size

A phone-sized window on a computer isn't a phone. Never write that installing was tested on Android or iPhone unless someone did it.

## Good habits

- Fixing a bug? First write a test that fails because of it.
- After writing a test, break the app on purpose and see it fail.
- Never loosen a test just to make it pass. If it is wrong, say why in the pull request.
- Write down what wasn't tested.
