---
name: new-app
description: Turn a fresh copy of PWA-Template into a new app. Use when Jim starts a new PWA, or when a repository made from the template still has its placeholder names.
---

# Make a new app

1. **Check where you are.** `git remote get-url origin` must not be `PWA-Template`. If it is, stop: Jim first makes a new repository with **Use this template** (`docs/getting-started.md`).
2. **Ask Jim, in one message:** the app's name, what it does in one sentence, who it is for, public or private, whether children use it, what it saves, and whether it needs anything outside the device. Suggest checking the name on the web, in app stores and in US trademarks before it is used.
3. **Follow `/start-change`** with the branch `feature/first-version`.
4. **Names.** Change them all together:
   - `version.js`: `id` (small letters and dashes; it can never change after publishing), `name`, `version` `1.0.0`, `url`, `more`, `share`, `invite`, `thanks`, `testing`, `notes`, and the kit settings in `docs/kit.md`. Keep `template` as it is, and never edit the kit files.
   - `manifest.webmanifest`: `id` is `"/repository-name/"` with the exact capital letters. Also `name`, `short_name`, `description` and colors.
   - `index.html`: title, description, the `og:` lines and `theme-color`.
   - `package.json`: `name`, then run `npm install --package-lock-only`.
   - `README.md` and `CHANGELOG.md`: start fresh ones for this app.
   - All four `icon-*.png` files, with the same sizes.
5. **The app.** Replace the example in `model.js`, `app.js` and `styles.css`. Start `schema` at 1 with no migrations. Update `HELP`, `STEPS`, the privacy note and `checks.js`.
6. **Tests.** Replace `tests/unit/samples.js`, `tests/browser/app.spec.js` and the list-specific parts of `data.spec.js`, `offline.spec.js`, `update.spec.js` and `data.test.js`. Keep what each test proves.
7. **Remove what isn't needed.** See "What is optional" in `docs/architecture.md`.
8. Run `npm run checks`. It fails until every placeholder is gone. Then use `/test` and `/prepare-release`.
9. **Tell Jim what only he can do:** protect `main`, turn on GitHub Pages, and approve a feedback address. Offer to add a public app to the app list, in its own pull request there.
