# Putting an app online

**The template itself is never published**, and nothing here publishes by itself. Each app is set up once, by hand.

## GitHub Pages: the simple way

This is how our apps work today: Pages shows whatever is on `main`. **So merging a pull request publishes it**, usually within a few minutes.

1. Merge the first version. The app's id, name and icons must be its own.
2. Open **Settings**, then **Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. Wait a few minutes, then open `https://jimperry-panda2770.github.io/your-repository/`.
5. Turn on **Enforce HTTPS** if it isn't on. Offline use needs it.

Keep the empty `.nojekyll` file. It tells GitHub to show the files as they are.

Everything on `main` can be opened on the web, including `docs/` and `tests/`. Phones only download the files listed in `sw.js`.

## Publishing an update

Before merging:

- [ ] The version is higher in `version.js` and `CHANGELOG.md`
- [ ] All checks are green, and someone tried it
- [ ] If the way information is saved changed, an upgrade from the published version was tried
- [ ] If it needs a new Apps Script, that was deployed **first**, and still works with the old app

After merging:

- [ ] The **Actions** tab shows that Pages finished
- [ ] Open the app. "Update ready" appears, sometimes after a few minutes
- [ ] Tap **Update now**. Check the version in Help, and that your information is still there
- [ ] For a public app, check its line on the app list

GitHub lets browsers keep files for about 10 minutes, so a phone may find the update a little later. For a few moments during publishing, GitHub might hand out some old and some new files. If an app acts oddly right after an update, publish a higher version to make every phone download it all again.

## Another host

Any host that serves plain files over HTTPS works. Check four things:

- `sw.js` and `version.js` aren't kept for long. Best is `Cache-Control: no-cache`.
- `manifest.webmanifest` is sent as `application/manifest+json`.
- The manifest `id` matches the folder. At the top of its own address, it is `/`. Change `repo` in `check-pwa.js` to match.
- The host can send security headers. Use them: the policy from `index.html`, plus `frame-ancestors 'none'`.

**Moving an app to a new address leaves people's information behind,** because a browser ties it to the address. First publish a version that asks people to save a backup file. Keep the old address, with a "We've moved" page.

## Later: approving each release separately

If merging and publishing should be two decisions, an app can use a Pages workflow with a **github-pages environment** that needs your approval. That needs extra permissions, so it isn't in the template. Decide it for each app.
