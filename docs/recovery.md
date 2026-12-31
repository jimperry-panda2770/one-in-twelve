# When a release goes wrong

**First: don't clear, reinstall or erase anything.** People's information is still on their phones, and those steps are the ones that would lose it.

## What to do

1. **Say what is wrong,** and since which version.
2. **Is saved information at risk?** If so, ask people not to open the app until it is fixed, or to choose **Later**.
3. **Go forward, not back.** Phones only accept a **higher** version number. Putting the old number back does nothing for people who already updated.

### Undo a change

On GitHub, open the merged pull request and choose **Revert**. It makes a new pull request that undoes it. Before merging that one:

1. Set a **higher** version than the bad one. If 1.4.0 is bad, publish 1.4.1.
2. Add a note: "Fixes a problem in 1.4.0."
3. Wait for the checks, try it, then merge.

By hand:

```bash
git fetch origin
git switch -c fix/undo-1.4.0 origin/main
git revert -m 1 <the merge commit>    # leave out "-m 1" if it was squashed into one commit
```

### Stop: did the bad version change how information is saved?

Then **don't simply revert.** The older code can't read the new shape. It would say "This app needs an update" and wait. Nothing is lost, but people are stuck.

Keep the new shape number and its upgrade step, fix the problem, and publish a higher version. Add a test with information saved by the bad version.

## Common problems

| What people see | What it means | What helps |
| --- | --- | --- |
| No update message | The version wasn't raised, Pages hasn't finished, or a file in `FILES` is missing | Look at **Actions**, then run `npm run check:pwa` |
| "The update didn't finish" | The new version didn't take over in time | Close the app completely and open it again |
| "Your list needs attention" | The saved information is damaged, or an upgrade failed. The original is untouched | **Save a copy of what's here** first. Then a fixed version, or **Bring back a backup** |
| "This app needs an update" | A newer version saved it | **Check for an update** |
| The wrong list is there | A restore, or something was deleted | **Menu**, **Backup**, **Earlier copies on this device** |
| A blank page | A script fault | Publish a fix. The next time the app is opened, the browser fetches it by itself. Close it completely and open it once or twice |

## A password or key was committed

1. **Cancel it now,** where it was made (Google Cloud, GitHub and so on). Deleting the file isn't enough: assume that someone has it.
2. Make a new one, and keep it out of the repository.
3. Remove it from the files with a normal pull request.
4. Look at the service's history for use you don't recognize.
5. Changing the repository's history needs a force-push. Only do that with a clear plan and Jim's approval. After step 1, it is usually not needed.

## Get back something deleted from the repository

Git keeps every commit. `git log --oneline -- app.js` shows a file's history, and `git show <commit>:app.js > app-old.js` brings an old one back as a separate file. On GitHub, open the file and choose **History**.

## Afterwards

Write a test that would have caught it. If our other apps could have the same problem, check them, and add the fix to the template.
