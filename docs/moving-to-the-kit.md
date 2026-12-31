# Moving a live app to the shared kit

For whoever moves the apps, one app and one pull request at a time. **This is not a list of changes already made.** On December 30, 2026, the kit was tried in throwaway copies of all twelve apps that have one. Every sheet opened, with the app's own colors. Real use, sign-in and phones were not tried.

## Steps

1. Start a branch from the newest `main`. Note the published version.
2. Copy `kit.js`, `kit.css`, `working.js` and `working.css` from PWA-Template. Add `back.js`, `back.css`, `vote.js` and `vote.css` too, except voting in Presence Billing. Add `snapshot.js` too, except in Presence Billing. Copy `saves.js` and `beta.js` only if the app uses them.
3. Add the settings from the table below to `version.js`.
4. Move the app's own colors, and its `.sw-…` swatches, out of the old `kit.css` into the app's styles, as `--kit-…`. See "Colors" in [kit.md](kit.md).
5. Change the app's own code where the table says so.
6. Add new files to `index.html` and to the offline list in `sw.js`.
7. Raise the version, and add a note.
8. Check it from a copy of the template: `npm run check:kit -- ../the-app`.
9. **Test it as an update:** open the published version, save something, then switch to the branch. Look at what was saved, the colors and text size, the stars already given, and "Updated to version X".

**Never change** the app's `id`, or the names it saves under. The kit keeps the names the old kits used: `stars`, `phone`, `outbox`, `version`, `look`, `tasks` and `used`.

## In every app

- **Back button:** connect the app's screens with `Back.start`. See "The Back button" in [kit.md](kit.md).
- **Feedback:** put `Kit.talkBtn()` on every screen, including setup, walkthroughs and sign-in, and on the pause screen of a game. Give `APP.context` the screen's name first.
- **Light and dark:** use `Kit.MODES`, so the choices say System, Light and Dark. In a game with its own themes, only menus and pop-ups follow it.
- **The picture:** add `snapshot.js`, except in Presence Billing. Mark the app's own fixed words `data-safe`, and test every screen with made-up private details. Only Vroom the vacuum, Jam Jar Tumble and the App list use `pictures: 'open'`. See "The picture for feedback" in [kit.md](kit.md).
- **Voting** is already in the app. Keep its menu line, help topic and privacy words.

- `credits`, `feedback`, `share` and the other actions keep their names.
- "Updated to version X" now also says the main change.
- After **Update now**, the old kits reloaded after 6 seconds whatever happened. This one waits for the new version, and explains if it doesn't come.
- Updates are looked for after 10 minutes away, not once an hour.
- Read aloud hides itself on phones with no voice of their own. Check buttons that call `speak` too, and give them the class `needs-voice`.

## Games: Vroom, My happy pet, Jam Jar Tumble, Huzzah Sudoku, Stardust 2048, Post 10 Bingo

These used the kit's names directly. Now they come from `Kit`, so the app needs a short file of its own, loaded right after `kit.js`:

```js
'use strict';
// Names from the shared kit that this game uses.
const { $, ACTIONS, open, close, row, icon, store } = Kit, kitOpen = Kit.open, kitToast = Kit.toast, kitHelp = Kit.help;
```

List only names the game uses and doesn't make itself. A name made twice stops the whole game from starting. In the trial, `shareText` clashed in Huzzah Sudoku and Stardust 2048, and `looks` in Post 10 Bingo.

In `index.html`, rename the dialog's id from `sheet` to `ksheet`, and in the game's own code change `'sheet'` or `'#sheet'` to match. Set `qr: 'qr.svg'` unless the app has `qrcode.js` and should draw its code.

**Learned from Stardust 2048, the first one moved:**

- Where the game or `rooms.js` cleans up the address, use `history.replaceState(history.state, …)`, not `null`. Back keeps its place there.
- A game's own rules for plain names such as `.ico`, `details` and `summary` reach into the kit's sheets. Make them narrower, such as `button.ico`.
- If the pause screen lies above `#update`, `#ktoast` and `#backnote`, raise those three in the game's own styles.
- When a style sheet gives menus their own colors, set `color` on the game's own screens only. The kit's messages use the colors the other way around.
- A function that Back or the first screen uses must exist before the first screen is drawn.

## Settings for each app

| App | Settings | Look out for |
| --- | --- | --- |
| Family Chore Assignments | `lastingNumber: false`, `qr: 'qr.svg'`, `readParts: '.card,.kid'`, `icons` for any it draws itself | Has its own `theme.js` and look screen, so no `looks` |
| 3D Print Requests | `lastingNumber: false`, `readParts: '.card,.kid'`, `icons` | It adds icons with `Object.assign(Kit.ICONS, …)`. That still works, but `icons` is tidier |
| Timeline Mileage | `qr: 'qr.svg'` | Its saved trips are in IndexedDB. The kit doesn't touch them |
| Vroom the vacuum | `grownUps` with `vote`, `pictures: 'open'`, `APP.picture` with `snapshot.js`, `contextLabel: 'Include what I was playing'`, `readBox: '.card'`, `qr`, `--kit-update: fixed` | Already has `APP.context` and `grownmenu` |
| My happy pet | `grownUps` with `vote` but not `feedback`, `qr`, `--kit-update: fixed` | Talks a lot: check every `speak` with no voice on the phone |
| Jam Jar Tumble | `qr`, `--kit-update: fixed` | |
| Huzzah Sudoku, Stardust 2048 | `qr`, `--kit-update: fixed` | `rooms.js` uses kit names too. Sudoku has its own text sizes (`data-z`) |
| Post 10 Bingo | `qr`, `icons` (person, play, horn, ear, cards) | Has no `kit.css` yet. Replace `onClose = …` with `Kit.whenClosed(…)`, and `self.onQuiet` and `self.onHush` with `APP.hushed` |
| Chore Pay | `buttons: 'k'`, `offline: false`, `looks` (green first), `fixed` | `careful`, `also` and `checks` stay in the app's file |
| Print List | `buttons: 'k'`, `offline: false`, `icons` | Has its own look screen. Move its `.starline`, print and contrast styles to `style.css` |
| Presence Billing | `buttons: 'k'`, `offline: false`, `looks`, `fixed`, `icons` | In testing: only its own chat moves it. Move the styles that undo its own rules to `style.css` |
| Food Roulette, Fun Roulette, Needs List | | These never had a kit. Moving them means replacing their own sheets, help and updates, which is a bigger job. For now they take only `back.js` and `back.css`, and the other changes in their own code |

**A privacy point to settle in Chore Pay, Print List and Presence Billing:** their feedback already sends a random number that stays with the phone, but the form doesn't say so. With the shared kit it does. Use `lastingNumber: false` if they shouldn't send one.

App list and the old Timeline Mileage page don't need the kit.
