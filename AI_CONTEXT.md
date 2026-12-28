# Project context

- Users and problem: The person who looks after the medicines at home finds out too late that a medicine has expired, and has no easy way to hear that its batch failed a government test.
- Stage: Planning. No application code exists.
- First release: Add a medicine, get an expiry ping, mark it finished, and still get a failed-batch ping with the dates it was taken.
- Settled: The name, and both pings as one main idea (D01).
- Approved technologies: Express and PostgreSQL (D03), and Prisma 7.10.1 to reach the database (D10). Proposed: React with Vite. Nothing is installed.
- Limits: I work alone. For now I spend Rs 0 and don't test on phones, so the first demo runs on my own computer (D09).
- Current task: Review the project documents for contradictions. Do not implement features.
- Out of scope: App code for now. The [roadmap](docs/ROADMAP.md) lists what waits and what will never be added, such as a medical chatbot.
- Open questions: Do strips at home still show the batch number and expiry date? Does a real bill show the maker? Do the dates of use help a doctor? Is the idea approved, and what is the last date?

Read [progress](docs/PROGRESS.md) and [requirements](docs/REQUIREMENTS.md). Before editing, restate the task and flag missing information. Refresh this brief when priorities change.

Last checked against D01 to D10 in the [decision log](docs/DECISIONS.md) on 29 December 2026.
