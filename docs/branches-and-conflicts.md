# Branches, pull requests and conflicts

## The normal way to make a change

1. **Get the latest and make a branch.** One branch for each task.
   ```bash
   git status                      # should say "nothing to commit"
   git fetch origin
   git switch -c feature/weekly-totals origin/main
   ```
2. **Make the change,** then test it: `npm run checks`.
3. **Look at it, then commit.**
   ```bash
   git diff
   git add app.js styles.css
   git commit -m "v1.2.0: Add weekly totals"
   ```
4. **Bring in main,** in case it moved while you worked. Then **test again**.
   ```bash
   git fetch origin
   git merge origin/main
   npm test
   ```
5. **Send the branch to GitHub.**
   ```bash
   git push -u origin feature/weekly-totals
   ```
6. **Open the pull request.** GitHub shows a **Compare & pull request** button. Fill in the form.
7. **Wait for the checks,** read **Files changed**, and merge if you're happy. Then choose **Delete branch**.

No computer? On GitHub's website, change a file, choose **Commit changes**, then **Create a new branch for this commit**.

## Reading a pull request

- **Conversation:** what changed and why, and how it was tested.
- **Files changed:** red lines were removed, green lines were added. Look for anything that doesn't belong.
- **Checks:** a green tick means it passed. For a red X, open it and read the last lines.
- Your ruleset may need every comment thread marked **Resolved** before it lets you merge.

To ask for a change, write a comment on the line, or tell Claude.

## Conflicts

A conflict means that two branches changed the same lines, and Git won't guess. **Nothing is broken, and nothing is lost.**

**The safe way out, always:** `git merge --abort`. Everything goes back to how it was before the merge.

To settle one:

1. `git status` lists the files. Each conflict looks like this:
   ```text
   <<<<<<< HEAD
   your branch
   =======
   what is on main now
   >>>>>>> origin/main
   ```
2. Understand what **both** sides were for. Usually both are needed.
3. Edit the file so both work, and remove the three marker lines.
4. `git add the-file`, then `git commit`, then `npm test`.

**Stop and get help** if you can't explain both sides, or if it is in `data.js`, `model.js` or `sw.js`.

`version.js` and `CHANGELOG.md` conflict often, because both branches took the same number. Keep both notes, and give yours the next number.

## Never

- `git push --force`. It can erase other people's work on GitHub.
- `git reset --hard`, `git checkout -- .` or `git clean` to get past a problem. They erase work that wasn't committed.
- Choosing "ours" or "theirs" for a whole file without reading it.

## "I started on main by mistake"

If you haven't committed yet, this moves your changes to a new branch and loses nothing:

```bash
git switch -c feature/weekly-totals
```
