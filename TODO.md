# TODO

## Actions

The default groups were exported as `.draftsActionGroup` files (zlib-compressed JSON). Icons use `symbol||<SF Symbol name>` with a `tintColor`.

- [ ] Update the kept Markdown keyboard scripts for performance, code quality, and current API: `markdownHeaderLevel.js` (keep the 3-level cap), `cycleBulletCheckbox.js`, `convertNotesToMarkdownTable.js`.
- [ ] Checklist and List: create two template drafts tagged `template` ("Checklist" with `## <|>` and `- [ ] `, "List" with `## <|>` and `- `), and two copies of the default New Draft with Template action configured with Default Template set to each.
- [ ] Build one importable `.draftsActionGroup` file with every kept action, icons and colors in the style of the current defaults.
- [ ] Go through every default action (Basic, Editing, Markdown, Processing, Tools) with Joel and decide which are needed. Remove or hide the rest.
- [ ] Later, if needed: adapt the default New Draft with Template for `{{field}}` prompts or `[[date|weekday]]` dates (features of the deleted `newDraftFromTemplate.js`, in git history).

## AI

Drafts 56 on macOS 27.3 supports Apple's Foundation Models: the built-in Chat Console (Pro), and `ModelSession` for scripts (`mode = "onDevice"`, multi-turn per instance, `instructions`, `respond()`, `isAvailable`, `lastError`).

- [ ] On-device AI chat action: open the built-in Chat Console in on-device mode (decided over a scripted `ModelSession` chat). Avoid the Claude modes: they need a metered Anthropic API key. On-device is free and unlimited; Private Cloud Compute is free within Apple's daily limits.

## Email

Decided: send through Fastmail's JMAP API from Joel's own address, in the background. Work mail is O365 and can't be reached from Joel's devices, so composing in Outlook isn't an option, and a real Fastmail sender is less likely to be filtered than Drafts' mail service.

- [ ] In Drafts, move the email action into the Dispatch group and change its Script step to `require("Dispatch/emailMarkdownAsHTML.js");`. It's broken until then, since the deploy removed the old `Messaging` folder.
- [ ] Shared Fastmail JMAP library (e.g. `Scripts/Library/fastmail.js`): API token, from address, and home/work addresses stored in a `Credential`; look up the account, identity, and Drafts/Sent mailboxes; create the email and submit it with `EmailSubmission/set`, filing the sent copy in Sent.
- [ ] Rework `Dispatch/emailMarkdownAsHTML.js` on the library: Home / Work / Other recipient (Other prompts for an address), first line as subject with leading `#`s stripped, Markdown rendered to HTML with a plain-text part too. Drop the Spark fallback. This also covers emailing work notes to myself, so no separate action. The Home address has changed: the old "Home Email" credential needs re-entering in Drafts, and the address stays out of the repo.

## Obsidian

- [ ] Maybe: an action to save a draft to Obsidian, replacing the old `Scripts/Productivity/saveToObsidian.js` (in git history).

## Repo

- [ ] Remove the commented-out BBEdit ctags line from `bin/Deploy Drafts Scripts.sh`, since the BBEdit project is gone.
- [ ] Update CLAUDE.md once the action set and the action-file workflow are settled.
