# Instructions for coding assistants

Read README.md, AI_CONTEXT.md, docs/PROGRESS.md and the relevant design documents. Inspect existing files. If instructions conflict, explain the conflict and ask for clarification.

- Plan substantial changes before editing. Stay within the requested scope.
- Preserve existing conventions and unrelated work. Ask before changing the stack or adding dependencies.
- Never include secrets or personal data in examples or commits. Do not force-push or perform destructive operations.
- Run relevant checks. Report changed files, results and anything untested.
- Propose updates to decisions and progress when the work changes them.

## Rules for this project

- Write no app code until the ten planning files are committed and I ask for it.
- Never write text that calls a medicine safe, fake or genuine, or that tells anyone to stop a medicine. Use the exact words in [requirements](docs/REQUIREMENTS.md#exact-words).
- Only the fixed matching rules may decide that a batch failed. AI may read a strip photo. It never decides a match and never fills in a missing batch number or date.
- Never make up users, test results, numbers or reviews. Write "assumption" next to a guess.
- Use sample data only, such as "Demo Syrup" and batch DEMO123. Keep real names, bills and strip photos out of Git.
- If a request goes against the [roadmap](docs/ROADMAP.md), for example adding WhatsApp, name the conflict and ask before editing.
- If a check fails, show the output and stop. Do not hide it or change the check to make it pass.

Project-specific checks: there are no build or test commands yet. For now, check that every link opens and that requirement and decision IDs match in all files.
