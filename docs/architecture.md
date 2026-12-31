# How the app works

There is no framework and no build step. What is in the repository is exactly what a phone downloads.

## What happens when the app opens

1. `index.html` sets the security policy, then loads `version.js` and `theme.js`, so the right colors show from the start.
2. `data.js` reads what is saved. If it is an older shape, it keeps a copy and upgrades it.
3. `app.js` draws the screen.
4. `kit.js` starts `sw.js`, which keeps the app's files on the device and looks for updates.

Scripts are plain files loaded in order. Each one makes a single shared name: `APP`, `Data`, `Model`, `Working`, `Kit`, `Back`, `Vote` and `Beta`.

## The files

| File | Job | Yours to change? |
| --- | --- | --- |
| `app.js`, `styles.css` | This app's screens and colors | Yes, replace them |
| `model.js` | What this app saves, how it is checked, and how old information is upgraded | Yes, replace it |
| `version.js` | Version, name, addresses and notes. Also read by `sw.js` | Yes, the values |
| `data.js` | Saves safely, and handles backups and earlier copies | Rarely. Every rule in it protects people |
| `sw.js` | Offline use and updates | Only the `FILES` list |
| `kit.js`, `kit.css`, `working.js`, `working.css`, `saves.js`, `beta.js`, `back.js`, `back.css`, `vote.js`, `vote.css`, `snapshot.js` | The kit our apps share | **Never inside an app.** Use settings. See [kit.md](kit.md) |

**Adding a file:** add it to `index.html` **and** to `FILES` in `sw.js`. The checks fail if you forget one. Use addresses without a slash at the start, because the app lives in a folder.

## What is optional

| Part | To remove it |
| --- | --- |
| Tester checklist | Set `testing: false`. To remove it fully, delete `beta.js` and `checks.js`, and their lines in `index.html` and `sw.js` |
| QR code | Delete `qrcode.js` and its lines. Sharing by link still works |
| Sharing | Set `share: false`. Do this for private apps |
| More of our apps | Set `more: ''` |
| Themes | Remove `looks` from `version.js`, and delete `theme.js` and its lines. The app then follows the phone's light or dark setting |
| `saves.js` | The starter app doesn't load it. See "saves.js or data.js?" in [kit.md](kit.md) |
| Voting | Delete `vote.js`, `vote.css` and their lines. It only shows while feedback has an address |
| `snapshot.js` | The picture for feedback. See "The picture for feedback" in [kit.md](kit.md) |
| Walkthrough | Remove `STEPS`, `walk` and the two lines that use them |
| `kit.js` | Possible, but `app.js` and `beta.js` use it. You would write your own sheets, help and update messages. Keep the rules in [Updates](#updates) |
| `optional/idb-store.js` | It is already left out |

**Keep these in every app:** the version, `sw.js` with updates that wait, the security policy, safe saving, backups when information is only on the device, and accessibility.

## Updates

1. A higher number in `version.js` makes the browser notice a new version. It asks when the app opens, and when someone comes back after 10 minutes or more.
2. `sw.js` downloads **all** files into a new offline copy named after the version. If one fails, the new copy is dropped, the old version keeps working, and it tries again later.
3. The new version waits. The app shows "Update ready", the main change, and **Update now**, **What's new** and **Later**.
4. After a yes, the new version takes over, this app's old copies are removed, and the page reloads. Other open windows keep their place and offer a **Reload** button.
5. If the person chose **Later**, the browser may finish the update once every window of the app is closed. This is how browsers work, and it can't interrupt anyone. The app then says "Updated to version X".

A game can hold the message back: set `APP.busy = () => true` while playing, and call `Kit.banner()` at a good moment. `APP.beforeUpdate` can finish saving first, or return `false` to say not now.

## Feedback

Feedback is **off** while `inbox` in `version.js` is blank. Nothing is sent, and nothing is stored to send later. The security policy blocks it as well.

To turn it on, **with Jim's approval**:

1. Set `inbox` to the approved address.
2. Add every outside address to `hosts` in `version.js`, and the same ones to `connect-src` in `index.html`. An Apps Script address needs both `https://script.google.com` and `https://script.googleusercontent.com`.
3. Add the app to the App Feedback script, or it will refuse the messages. It also has to accept all four kinds: Idea, Problem, Question and Comment.
4. Raise the version, check the privacy note, and send one test.

**The same message can arrive twice**, because some browsers try again by themselves when a connection drops. Its `id` stays the same, so the script should ignore an `id` it already has.

Each message holds the app's id and version, the stars, the kind, the comment and random numbers. With `lastingNumber: false`, every number is used once, so messages can't be tied to a phone. Without that setting, one number stays with the phone, and the form says so. `APP.context` can add a few words about the app, such as the level. **Never put anything about the person in it.** The form shows it, and people can untick it.

## Google sign-in and Apps Script

These are not included, because most apps don't need them. Chore Pay, Print List and Presence Billing show how they fit together. Read "Google sign-in and Apps Script" in [Security and data](security-and-data.md) first.

## Which phones and browsers

**Supported and tested: Chromium,** the engine inside Chrome and Edge, on Android phones and computers. It has to be version 123 or later (spring 2024), because the colors use `light-dark()`. On older ones the app may work but look wrong.

**Not guaranteed: Firefox and Safari.** The app is written to web standards and nothing blocks them, so it may work well there. But no test runs in them, and a problem that only happens there isn't a reason to hold a release.

**iPhones and iPads count as Safari.** Browsers there normally use Safari's engine, including Chrome, so our apps aren't guaranteed on them. The app still shows how to add it to an iPhone's Home Screen, for people who want to try.
