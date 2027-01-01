---
name: prepare-release
description: Get a finished branch ready for Jim to review, and open a pull request. Use when work on a branch is done. It never merges or publishes.
---

# Prepare a pull request

1. **Commit what belongs.** `git status` should hold only this task's files.
2. **Bring in main.** Run `git fetch origin`, then `git merge origin/main`. Follow `/start-change` for conflicts.
3. **Version.** If anything people download changed, raise `version` in `version.js`, add a note at the top, and add the same version to `CHANGELOG.md`. While `testing` is true, add its list to `checks.js`, with an item for each fixed issue. `docs/versioning.md` says which number to raise. If `main` already took that number, use the next one.
4. **Saved information.** If its shape changed, confirm there is a new step, a sample of the old shape, and a test that upgrades it.
5. **Standards.** Run `npm run check:standards -- --online`. Correct `scripts/standards-here.json` when this change added something, and look at the app itself for what code can't show. Say in the pull request what is still missing.
6. **Read everything:** `git diff origin/main...HEAD`. Look for secrets, names, leftovers, unrelated changes, new outside addresses, and Help that no longer matches.
7. **Test again** with `npm test`, because `main` was brought in. Fix problems, then repeat.
8. **Tell Jim** the title (`v1.2.0: What changed`), a short summary and the branch, then push: `git push -u origin the-branch`. Never use force. If GitHub refuses, stop and report the exact message.
9. **Open the pull request** into `main`, with every part of the template filled in and real test results.
10. **Watch the checks** if you can see them. Yellow warnings don't stop a merge, but tell Jim about them. Otherwise ask Jim to open the pull request's **Checks** tab. Don't say they passed until someone has seen it.
11. **Stop.** Give Jim the link, what to try by hand, and whether merging publishes the app. Wait for his yes to merge.

After a merge that Jim approved: open the live app, confirm the version, and check that an existing list or game is still there.
