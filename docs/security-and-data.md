# Security and people's information

The first rule: **a failure may stop the app from saving, but it may never lose what was already saved.**

## Where information is kept

| | localStorage, with `data.js` | IndexedDB, with `optional/idb-store.js` |
| --- | --- | --- |
| Good for | Lists, games, settings. Almost every app | Photos, or more than a few million characters |
| Included | Yes | Only when needed |

Things to know about both:

- **All our apps share one web address**, `jimperry-panda2770.github.io`, so they share one storage area. Every name starts with the app's `id`. Never use `localStorage.clear()`, and never change `id` after publishing.
- Clearing the browser's data, or deleting the app on some phones, erases it. Safari may also erase a website that hasn't been opened for a week, unless it was added to the Home Screen. **Only a backup file survives all of this.**
- It isn't locked. Anyone who can unlock the phone can read it.

## How data.js protects it

- It reads what is there and checks all of it before using any.
- Before an upgrade or a restore, it saves an exact copy and reads the copy back. Then it makes one single write.
- If anything fails, the original stays, saving is switched off, and the app explains. An empty screen can never be saved over real information.
- An older version of the app never writes over information from a newer one.
- It keeps the three newest earlier copies. People can bring one back from **Backup**.

| `load()` says | It means |
| --- | --- |
| `new`, `ok`, `upgraded` | All is well |
| `damaged` | It can't be read, or something in it is wrong |
| `failed` | An upgrade didn't finish |
| `newer` | A newer version saved it |
| `unavailable` | The browser blocks saving, such as in private browsing |

## Changing what is saved: the safe way

Adding, renaming or removing anything that is saved is **high risk**. Example: every item gets a color.

1. **Write the old shape down first.** Add a realistic sample to `tests/unit/samples.js`. Never edit the older samples.
2. In `model.js`, raise `SCHEMA` from 3 to 4.
3. Add one step, and leave the old ones alone:
   ```js
   4: old => ({ ...old, schema: 4, items: sameCount(old.items, old.items.map(i => ({ ...i, color: 'none' }))) })
   ```
4. Change `tidy` and `newItem` to match. `tidy` must **throw** when something is wrong. It must never quietly drop an item.
5. Test upgrading from **every** older sample, and compare each item, not just the count.
6. Try the real thing: open the published version, add information, then update.
7. Say so in the changelog under **Saved data**, and raise at least the minor version.

A step must not ask the internet for anything, use today's date as if it were old information, or guess. If something is unknown, save it as unknown (`null`).

**Removing information** can't be undone by a later version. Ask Jim, keep it unused for at least one version first, and tell people.

### With IndexedDB

- Steps work the same way, and an upgrade is one transaction: if any part throws, the browser undoes everything.
- List each store a step changes in `copies`, so the old records are kept until the next upgrade.
- In a step, wait only for work in that same transaction. Waiting for a download, a timer or a picture to be resized ends the transaction early.
- `everything()` and `replaceAll()` are for backup files. Check a file completely before `replaceAll()`. Photos have to be turned into text for a JSON file.

### An app that already saves in its own way

Don't switch it to `data.js` in the same change as anything else. Give it its own pull request, with samples taken from the published app (made-up contents, real shape), and keep the old storage name until a later version.

## Backup files

A backup says which app and version made it, its shape, when it was made, and a checksum. Files that are cut short, edited, from another app or from a newer version are refused with a reason. Older ones are upgraded. Nothing changes until the person agrees.

The checksum finds accidents. It doesn't prove who made a file. Backup files aren't locked, so tell people to keep them private.

## Security rules

- **Secrets:** none, ever. Everything in a public repository can be read by anyone, and deleting it later doesn't remove it from the history. If one gets in, **cancel it first** where it was made, then see [Recovery](recovery.md).
- **What people type** is shown with `textContent`, or passed through `Kit.esc()`. Never put it straight into `innerHTML`.
- **Files and answers from outside** are checked before use: type, size, length and allowed values.
- **The security policy** in `index.html` allows only the app's own files. Each outside address has to be approved, and listed both there and in `hosts` in `version.js`. The checks compare them.
- **No tracking**, advertising or analytics.
- **Packages** are only for testing. `npm audit` and GitHub's review run on every pull request. Installing uses `--ignore-scripts`, so packages can't run their own code while they are installed.
- **Code copied from others**, such as `qrcode.js`, isn't watched by those tools. Write down where it came from, its version and license, and look for problems when the template is reviewed.

## Google sign-in and Apps Script

Not part of the template. For an app that needs them:

- A Google **client ID** and an Apps Script **web address** are meant to be seen, and may be in the code. A **client secret**, service account file or access token may not.
- The web address is public, so **the script has to protect itself.** Check who is asking on every request, in the script. Hiding a button in the app protects nothing.
- For Google sign-in, the script must verify the token with Google, and check that it was made for this client ID and hasn't expired. Then it looks the person up in its own list.
- Check every value again in the script. Limit lengths, refuse unknown fields, and stop text that starts with `=`, `+`, `-` or `@` from becoming a formula in the Sheet.
- Use a lock (`LockService`) when two people could save at once.
- "Execute as me, anyone can access" gives the script all of your permissions. Ask for as few as possible, and send back only what that person may see.
- Don't keep private answers in the offline copy, and don't keep sign-in tokens in `localStorage`.
- Google's sign-in button needs more addresses in the policy, and inline styles. Allow those only in that app. The checks will flag the inline styles on purpose, so that app needs an agreed exception written into its own `check-pwa.js`.

## What this doesn't protect against

- Someone with the unlocked phone, or harmful browser extensions.
- Someone who takes over the GitHub account. Turn on two-step sign-in.
- Other pages at the same web address. All our apps can technically read each other's storage, so a problem in one can reach the others. Never put other people's code at that address.
- The policy is in the page, because GitHub Pages can't send it as a header. A few protections, such as stopping other sites from showing the app in a frame, only work as a header.
