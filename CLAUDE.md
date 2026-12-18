# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

JavaScript action scripts for the [Drafts](https://getdrafts.com) app (macOS/iOS). Each file in `Scripts/` is run by a Drafts action's "Script" step inside Drafts' JavaScriptCore runtime, not Node.js or a browser. There is no build, package manager, linter, or test suite.

The actions themselves (name, icon, color, steps) live in Drafts' database, not in this repo. An action's script step typically just calls `require("Folder/file.js")` so the logic stays here under version control.

## Deploy

```sh
"bin/Deploy Drafts Scripts.sh"
```

This rsyncs `Scripts/` into Drafts' iCloud library folder (`~/Library/Mobile Documents/iCloud~com~agiletortoise~Drafts5/Documents/Library/Scripts/`) with `--delete`, so anything removed here is removed there too. The Nova "build" task (`.nova/Tasks/Drafts.json`) runs the same script. `~/Code` is a symlink to `~/Syncthing/Code`, which is why the script's paths work.

Testing happens by running the corresponding action in Drafts; scripts can't be executed locally. Drafts' own database (in `~/Library/Group Containers/`) is blocked by macOS privacy protection, so ask the user to export action groups when you need to see action definitions.

## Runtime conventions

- Scripts use Drafts globals directly: `draft`, `editor`, `context`, `Prompt`, `Draft`, `Workspace`, `app`, etc. Use `context.fail()` / `context.cancel()` to stop an action; `console.log` writes to the Drafts action log.
- `require("Folder/file.js")` loads another script relative to the Drafts `Library/Scripts/` folder (i.e. relative to `Scripts/` here).
- Secrets are never in source; collect them at runtime via `Credential.create(...)`.
- Prefer a built-in Drafts action step (or a default action) over a script when it can do the job.

## Layout

Folders under `Scripts/` roughly mirror Drafts action groups. `KB-*` folders hold scripts for keyboard-row actions (editor manipulation). Other folders hold full actions that operate on the whole draft or send it elsewhere.

Each script starts with a `// Title` comment naming the action it belongs to.

When creating a new action, ask which action group it belongs to before choosing its script's folder. Code shared by several scripts goes in `Scripts/Library/`.

## Commit conventions

Every commit message starts with a bracketed scope: the script or action name for changes to one script (e.g. `[editDraft] Add GPT-4 Turbo support`), or `[Repo]` for deploy tooling (`bin/`, `.nova/`), CLAUDE.md, and repo-wide changes.

## My Preferences

- Writing style
   - Don't use em dashes in any written copy (code comments, commit messages, etc.). Use a comma, period, or restructure the sentence instead.
- Version Control
   - Work on `master` only. Don't create branches in this repo.
   - Only commit to the repo when asked.
   - When committing, include untracked files.
   - When committing, if there are unstaged changes predating your session, please include them.
   - When committing, you should not push to origin until I tell you to.
- Code review
   - Always run a code review (the `code-review` skill) on the changes before finalizing work, and fix or report what it finds. Finalizing means calling the work done or committing it.
- I store our shared to-do list in TODO.md. Please create it if it doesn't exist already. To-dos should be deleted once complete, but only after I confirm this is ok.
