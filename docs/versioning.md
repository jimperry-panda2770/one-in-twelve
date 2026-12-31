# Versions

A version has three numbers: **major.minor.patch**, such as `2.4.1`.

| Raise | When | Example |
| --- | --- | --- |
| **Patch**: 2.4.1 to 2.4.2 | A fix, or clearer words. Nothing new to learn | A button that didn't work |
| **Minor**: 2.4.1 to 2.5.0 | Something new, or how information is saved changed with an automatic upgrade | A weekly total |
| **Major**: 2.4.1 to 3.0.0 | People have to do something, something they use is gone, or it can't be undone | A new address, or removing a kind of information |

Start at 1.0.0. After raising a number, the ones after it go back to 0. Never use a number twice, and never go back.

## Every release

1. **`version.js`:** raise `version`, and add a note at the **top** of `notes`. `main` is the one line people see in the update message. `items` is the full list. Write what people will notice, in plain words.
2. **`CHANGELOG.md`:** add the same version at the top, for developers. Use a **Saved data** heading when the shape changed.
3. **`checks.js`:** while the app is in testing, add what testers should try.
4. **`template`** in `version.js` changes only when the app is matched with a newer template.

The checks fail if the two files don't match, a note is missing, or files that people download changed without a higher version. Changes only to documents, tests or workflows don't need one.

## The offline copy

It is named after the version, such as `garden-notes-1.2.0`. A higher version makes a new copy and downloads every file again. There is no separate number to keep up. This is why a change without a new version would never reach phones.

## The saved shape has its own number

`SCHEMA` in `model.js` counts separately: 1, 2, 3. Raise it only when the saved shape changes. Many releases can share one shape. See [Security and data](security-and-data.md).

## Four different numbers

| Number | Where | Means |
| --- | --- | --- |
| `version` | `version.js` | The app's version. People see this one |
| `template` | `version.js` | The template version it was last matched with |
| `SCHEMA` | `model.js` | The shape of saved information |
| `VERSION` | `kit.js` | The version of the shared kit. Only PWA-Template raises it |

`version` in `package.json` isn't used. Nothing is published to npm.
