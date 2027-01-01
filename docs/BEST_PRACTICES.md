# Engineering practices

- Naming and modules: a file is named after its job. `rules/match.js` decides a match and `rules/dates.js` works out dates. They never touch the database or the network, so I can test them alone. `pings.js` finds the pings that are due, and `push.js` hands one to a push service. Routes stay in `routes/`, database code in `db/`, the tables in `prisma/schema.prisma`, the screens in `web/`, and the list script in `scripts/`. Names say what they hold, such as `expiryMonth`, `cleanBatch` and `lastDay`.
- Validate input and permissions on the server. The browser checks too, but only to help the person sooner. The home always comes from the sign-in, and every query for a medicine has the home in it.
- Keep credentials outside Git. The database password, the list key and the push key live in `.env`. Git gets only `.env.example`, with the names and no values.
- Use sample data in tests, screenshots and demos. No real names, bills or strip photos in Git. Logs never hold emails, nicknames or medicine names.
- Save rows that belong together in one Prisma call or one `$transaction`. In [test 3](TECH_STACK.md#evidence), two separate calls left a half medicine every time the second one failed.
- Two requests can save the same thing at the same moment. Use `createMany` with `skipDuplicates`, or catch Prisma's error `P2002` and read the row again.
- Send a day to the screen as text without a time, such as `2026-10-03`. With a time, it can turn into another day in another time zone.
- Read every migration file before it runs. If Prisma wants to drop a column that I only renamed, write `RENAME COLUMN` instead.
- If a query needs SQL, use `$queryRaw`, which keeps the values apart from the query. Never build a query by joining text.
- Loading, empty, error and retry each have their own message. An empty list and a failed request never look the same. A retry uses the same request ID.
- Use only the [exact words](REQUIREMENTS.md#exact-words) for medicines. If a new message is needed, add it there first.
- Look: large text, one main button on each screen, and real pictures more than icons. Colour is never the only sign.
- Write a short comment only when the code can't show the reason.
- For each requirement, test success, invalid input and denied access where relevant.
- Review staged changes with `git diff --cached` before each commit. I must be able to explain every line, also when AI wrote it.

## First tests to write

The tests for reading dates, the match, the homes and the expiry ping are in `tests/`. The others come with their step.

| Rule | Cases |
|---|---|
| Dates | 03/2027 gives 31 March 2027. 02/2028 gives 29 February 2028. 13/2027 and 2027 alone are refused |
| Last day | 30 tablets, 1 a day, from 3 October 2026 gives 1 November 2026. 10 tablets, 3 a day, gives 4 days. 0 a day is refused |
| Match | One case for each row of the [matching rules](REQUIREMENTS.md#matching-rules) |
| Homes | Home A asks for a medicine of home B and gets "not found" |
| Expiry ping | 03/2027 gives one ping on 1 March and one on 1 April, and none at night |
| Failed-batch ping | Loading the same list twice sends one ping |

## Verification

- `npm test` runs all tests. They empty their tables first, so they only run on their own database.
- `npm run measure` runs after each change to a matching rule. "Another medicine and maker" must stay at 0 failed. If another number gets worse, there must be a reason for it in [test 1](TECH_STACK.md#evidence).
- Each new screen is checked at 360 px wide, and with only the keyboard.
- Once the app is online, every push to `main` goes live. So all checks run before the push.

In the planning files I check that:

- every link between the files opens
- requirement and decision IDs match in all files
- no template prompts or example answers are left
- no private information is in the files
