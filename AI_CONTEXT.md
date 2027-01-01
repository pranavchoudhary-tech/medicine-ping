# Project context

- Users and problem: The person who looks after the medicines at home finds out too late that a medicine has expired, and has no easy way to hear that its batch failed a government test.
- Stage: Prototype. Steps 1 to 3 of the [build order](docs/ROADMAP.md#build-order) work: it loads the government lists, checks a typed batch, keeps the medicines of a home behind a sign-in, and sends the expiry ping. The failed-batch ping and the dates of use are not built yet.
- First release: Add a medicine, get an expiry ping, mark it finished, and still get a failed-batch ping with the dates it was taken.
- Settled: The name, and both pings as one main idea (D01).
- Approved technologies: Express and PostgreSQL (D03), Prisma 7.10.1 to reach the database (D10), and React with Vite (D11). Node's own test runner. No other packages without asking.
- Limits: I work alone. For now I spend Rs 0 and don't test on phones, so the first demo runs on my own computer (D09). Going online is prepared and waits for CDSCO's permission (D14) and for what the [roadmap](docs/ROADMAP.md#before-it-goes-online) lists.
- Current task: I try out step 3 and explain it in my own words. Steps 4 and 5 come one at a time, each only when I ask.
- Out of scope for the prototype: Photo reading and "delete my data". The [roadmap](docs/ROADMAP.md) lists what waits and what will never be added, such as a medical chatbot.
- Open questions: Do strips at home still show the batch number and expiry date? Does a real bill show the maker? Do the dates of use help a doctor? Is the idea approved, and what is the last date?

Read [progress](docs/PROGRESS.md) and [requirements](docs/REQUIREMENTS.md). Before editing, restate the task and flag missing information. Refresh this brief when priorities change.

Last checked against D01 to D17 in the [decision log](docs/DECISIONS.md) on 1 January 2027. D14 to D17 are still proposed.
