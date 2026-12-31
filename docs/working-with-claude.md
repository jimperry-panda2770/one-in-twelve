# Working with Claude

`CLAUDE.md` holds the rules Claude follows in this repository. Claude Code reads it by itself. In a chat that doesn't, start with: "Read CLAUDE.md in this repository first."

## Skills

| Say | Claude will |
| --- | --- |
| `/new-app` | Turn a fresh copy of the template into your app |
| `/start-change` | Get the latest, make a branch, and agree on a plan |
| `/test` | Run the right tests, and report what really happened |
| `/prepare-release` | Bring in main, test again, and open a pull request |
| `/update-from-template` | Compare an existing app with the template, and suggest improvements one by one |

You can also ask in your own words: "Use the start-change skill and add a weekly total."

## A good request

> Use the start-change skill. On the main screen, show how many items were finished this week, under the list. Don't change what is saved. When it works, prepare a pull request.

Say what you want to see, where, and what must stay as it is. Add a picture if it helps. Ask for one thing at a time, so each pull request is easy to read and easy to undo.

## What needs your yes

Claude can read, make branches, write code, test, and open pull requests. It asks before anything else:

- merging or publishing
- changing repository settings or rules
- changing how information is saved, or removing any
- a new outside address, sign-in, package or feedback address
- anything on another repository

A yes covers only what was named. "Looks good" about a plan isn't a yes to merge.

## Checking Claude's work

- Read the pull request's **Testing** part. It should have numbers, and a list of what wasn't tested.
- Trust the **Checks** tab over anyone's words, Claude's included.
- Ask: "What could go wrong with this?" and "Show me the test that proves the old lists still open."
- Try the app yourself. Claude can't hold a phone.

## What protects you

| | What it does | How strong |
| --- | --- | --- |
| GitHub ruleset | Stops changes to main without a pull request | Strong. GitHub enforces it for everyone |
| Required checks | Stop a merge while something fails | Strong, once you turn them on |
| `CLAUDE.md` | Tells Claude the rules | Claude follows it, but nothing forces it |
| `.claude/settings.json` | Blocks some risky commands in Claude Code | Helpful, but can be avoided or switched off. It has no power on GitHub |

If Claude and a rule on GitHub disagree, GitHub is right. Claude shouldn't look for a way around it.

Never paste a password, key or token into a chat.
