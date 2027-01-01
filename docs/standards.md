# What every app needs

`scripts/standards.json` is the one list of what Jim wants in every app, newest first. It is the same file in every app. `npm run check:standards` compares an app with it, and says what is missing.

**It never stops a merge because something is missing.** An urgent fix shouldn't wait for a new standard. On GitHub, what is missing shows as a yellow warning on the pull request.

## Each app's answers

`scripts/standards-here.json` has one answer for each standard:

| Answer | Means |
| --- | --- |
| `"yes"` | The app has it |
| `"not yet: why"` | It is missing. The check keeps reminding us |
| `"not here: why"` | Jim decided that it isn't for this app. Only he decides that |

The check looks at the code wherever it can, so a **yes** that the code doesn't show gets a warning. It can see that a part is there, not that it works well. That is what the tests are for. At the end it lists what only a person can see.

Only a mistake in the answers makes the check fail: a misspelled name, an unknown answer, or a missing reason.

## When Jim approves a new standard

1. In PWA-Template, add it at the **top** of `scripts/standards.json`: `id`, `since` (the day he approved it), `name`, `what`, and `check`. Use `code` when code can show it, and add a line to `LOOKS` in `scripts/check-standards.js`. Otherwise use `hand`.
2. Build it into the template, or answer `not yet` in `scripts/standards-here.json` with the reason.
3. Raise the version, as for any change to the template.

Every app then shows it as new the next time its checks run on GitHub, because the workflow asks the template for the newest list. Nothing in an app changes by itself.

## When an app gets an update

1. Run `npm run check:standards -- --online`.
2. Put what is missing in the plan for Jim: what, how big, and whether to add it now, later or not at all. He chooses.
3. Copy the newer `scripts/standards.json` and `scripts/check-standards.js` from PWA-Template, and correct the answers.

To look at any app from a copy of the template: `npm run check:standards -- ../garden-notes`. An app without answers is judged by its code alone.
