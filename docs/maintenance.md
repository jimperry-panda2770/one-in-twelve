# Looking after the template and the apps

## Changing the template

The template follows its own rules: a branch, a pull request, green checks, and Jim merges.

1. Is it useful for **most** apps? If it is only for some, put it in `optional/`, or describe it in the docs.
2. A new standard for every app goes at the top of `scripts/standards.json`. See [Standards](standards.md).
3. Raise `version` **and** `template` in `version.js`. In the template they are always the same.
4. In `CHANGELOG.md`, write what existing apps would need to do.

New repositories get the newest template. **Existing apps never change by themselves.**

## Bringing an improvement to existing apps

One app at a time, each in its own pull request. In a chat that can reach the app, say:

> Use the update-from-template skill on Needs List. Show me the differences first, and don't change anything yet.

Claude compares the files, lists what belongs to that app, points out risks, and suggests changes one by one. You choose.

**A careful order for an older app:**

| Step | What | Reaches people's phones? |
| --- | --- | --- |
| 1 | `CLAUDE.md`, skills, forms, docs, `.gitignore` | No |
| 2 | Checks, linting and workflows. Fix only what they find that is truly wrong | Mostly no |
| 3 | Protect main and turn on security, as in [Getting started](getting-started.md). The check from step 2 has to be on `main` first. Run `npm run check:setup -- owner/repository` from the template to see what is missing | No. These are settings |
| 4 | Browser tests for what that app does | No |
| 5 | Security policy, and the shared kit. See [Moving to the kit](moving-to-the-kit.md) | Yes. New version |
| 6 | `sw.js` | Yes. Test the update from the published version |
| 7 | Saving and upgrades | Yes. The highest risk. Always by itself |

It is fine for an app to stop after step 4. Start with a simple app, and wait a few days between steps 5, 6 and 7.

**If an app has no skills yet,** copy `.claude/skills/update-from-template` into it first, or ask Claude to read the skill from the template.

**Existing apps won't pass `check-pwa.js` unchanged.** It looks for the template's way of writing some things, such as the name `FILES` and `PREFIX`. Adjust the check to fit an app that is already safe. Don't rewrite a working app to please a check.

## Every month

- Look at Dependabot's pull requests. If **All checks** is green, they are usually safe to merge, because they only touch testing tools. For a new major version, read its notes first.
- Look at the Monday **Security** runs under **Actions**. GitHub turns off scheduled runs in a public repository after about 60 days without activity, and emails you first.

## Every six months

- Is Node 22 still supported? If not, raise it in `package.json` and both workflows.
- Is `qrcode.js` still fine? Dependabot doesn't watch files copied from others.
- Do the phone steps in [Testing](testing.md) by hand.
- From the template, run `npm run check:standards -- ../the-app` on a few apps.
- Read `CLAUDE.md` again. Does it still say what you want?
