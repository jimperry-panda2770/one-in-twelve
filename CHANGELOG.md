# Changelog

What changed in each version, for developers. People using the app see the notes in `version.js` instead.
The newest version is first, and must match `version` in `version.js`. The checks fail if it doesn't.

Use these headings when they apply: Added, Changed, Fixed, Removed, Security, **Saved data** (any change to what is stored, and how it is upgraded).

## [1.3.1] - 2026-12-30

### Changed
- **Shared kit 2.2.1.** Copy it over 2.2.0. Nothing else in an app has to change.

### Fixed
- The small picture in Feedback was 32 pixels wide on a phone. It is now at least 48, so it's easy to tap.
- Help search looks at the words people see. Before, `&amp;` was searched as it is written, not as "&".

### Security
- Help search no longer removes tags with a pattern, which CodeQL marks as "Incomplete multi-character sanitization". The result was only ever compared, never shown, so it couldn't be misused.

### Saved data
- No change.

## [1.3.0] - 2026-12-30

### Added
- **Shared kit 2.2.0.** Apps on 2.0.0 and 2.1.0 keep working.
- With `snapshot.js` loaded, the kit takes the picture for feedback by itself. An app no longer needs `APP.picture`, but can still give its own.
- A note beside the picture's box: add it only if it helps show what you're telling us about.
- `Kit.allSafe()`, for a sheet that shows only the app's own words, and `APP.leaveOut`, for parts to leave out of the picture.
- `tests/browser/private.js` and `picture.spec.js`: made-up private details on every screen, and a check that no screen was forgotten.

### Changed
- The starter app loads `snapshot.js`.
- An open pop-up is now part of the picture.

### Security
- **The picture covers every word, photo, drawing and QR code unless it's inside a part marked `data-safe`.** `data-private` wins inside a safe part. Only an app that shows nothing private sets `pictures: 'open'`. An app that forgets the setting is covered.
- Words hidden in a closed section are no longer painted.

### Fixed
- In the picture, a color with no blue in it, such as pure red, was left out. Drawings are now cut to their outline and as see-through as on the page. The page's own background shows, not black, and a line on one side of something isn't drawn all the way around.

### Saved data
- No change.

## [1.2.0] - 2026-12-30

### Added
- **Shared kit 2.1.0.** Apps on kit 2.0.0 keep working, and get the parts below when they take the new one.
- `back.js` and `back.css`: the phone's Back button, from Presence Billing. It closes pop-ups, asks before something typed is lost, and needs a second press to leave. A link to a place in the app, such as a room link, isn’t taken for a press of Back. It also works in an app without `kit.js`.
- `vote.js` and `vote.css`: voting on ideas, unchanged from the live apps.
- `snapshot.js`: the picture of the screen, unchanged from Vroom the vacuum. Off unless an app gives `APP.picture`.
- `Kit.talkBtn()`: the speech bubble, for an app's own screens. The kit puts it on every sheet by itself.
- `npm run check:kit` also checks `back` and `vote` files in an app without `kit.js`.

### Changed
- Feedback opens in a window of its own, `#kfeed`, on top of the sheet, so nothing half typed is lost. Afterward it offers **Send another**. A tap outside doesn't close it once something is typed.
- App details go in the message's `details`, not at the end of the comment, and star-only ratings can have them too. The App Feedback script already accepts this.
- The light and dark choices are **System**, Light and Dark. What people chose is kept.
- The five rating stars never wrap. They get smaller.
- In children's games, feedback doesn't go behind the grown-ups question any more, and voting does.

### Saved data
- No change to the list. Voting adds `voter`, `votes`, `votes.draft`, `votes.wait` and `ideas` under the app's own name, the same names the live apps use.

## [1.1.0] - 2026-12-30

### Added
- **One shared kit for every app**, version 2.0.0: `kit.js`, `kit.css`, `working.js`, `working.css`, `saves.js` and `beta.js`. It joins the twelve kits in the live apps. It is never edited inside an app: differences are settings in `version.js` or code in the app's own files. `docs/kit.md` lists every setting, and how to move each app.
- `npm run check:kit` compares an app's copy with the template. On GitHub it also asks the template which copies are real.
- `docs/moving-to-the-kit.md`, for moving the live apps one at a time.
- `.github/rulesets/protect-main.json`, to protect `main` by importing one file.
- `saves.js`, unchanged from the live apps, with its own tests.

### Changed
- The app looks for an update after 10 minutes away, not once an hour.
- The kit replaces the template's first version, which no app used. `about` is now `credits`, and colors and text size are part of the kit.

### Saved data
- No change to the list. The look is saved under the same name and in the same shape.

## [1.0.0] - 2026-12-29

### Added
- The standard PWA template: a working starter app in plain HTML, CSS and JavaScript.
- Reference versions of `kit.js`, `kit.css`, `working.js` and `working.css`, and the tester checklist.
- `data.js`: saving, upgrades, earlier copies and backup files that protect people's information.
- `optional/idb-store.js`: the same protection for IndexedDB, for apps that need it.
- Checks for syntax, code mistakes, PWA setup and readiness, with unit tests, and browser tests in Chromium at computer and phone sizes.
- Chromium (Chrome and Edge) is the supported browser engine. Firefox and Safari, including iPhones, aren't guaranteed.
- GitHub Actions workflows with read-only permission, issue forms, a pull request checklist and Dependabot.
- `CLAUDE.md`, five Claude skills and documentation.

### Saved data
- The starter app saves its list as shape 3. Shapes 1 and 2 were never published. They are examples of upgrades.
