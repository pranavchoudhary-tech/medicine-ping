# Decision log

Earlier entries stay here when a decision changes. The new entry links to the old one.

## D01 — Both pings are one main idea

- Date and owner: 28 December 2026, project maintainer
- Status: Accepted
- Context: An expiry date is easy to understand. A failed batch is rare, but it is more serious.
- Alternatives: Only expiry pings, or only failed-batch pings.
- Choice and reason: Both, from the same saved medicine. When I describe the app, expiry comes first, because it gives people a reason to start. The failed batch is the reason to choose this app over a phone reminder. Results come late, so the app also keeps the dates of use. India's [official side-effect form](https://ipc.gov.in/images/ADR-Reporting-Form1.3.pdf) asks doctors and chemists for the same dates.
- Similar projects: [DawaShield](https://github.com/micneeraj/dawashield) and [med-cycle](https://github.com/Deeksha-coder-web/med-cycle) already have both pings. [DawaSarthi](https://github.com/AtharvS-dev/dawasarthi) has a dose log, but I did not find it used with a failed batch. I searched about 185 projects and read the closest ones. That is not proof, so I never say "first" or "only".
- Consequences: One idea covers both needs. I have two kinds of pings to build and test.
- Revisit when: Ten people have said which ping they want first, or a doctor says the dates don't help.

## D02 — A computer in India downloads the government list

- Date and owner: 28 December 2026, project maintainer
- Status: Accepted on 29 December 2026
- Context: The government page did not open from other countries (test 2 in [technology choices](TECH_STACK.md#evidence)).
- Alternatives: A hosting server abroad, or a paid server in India.
- Choice and reason: A small script on my computer. It costs nothing, and the page opens from here.
- Consequences: If my computer is off, new results come later. The app always shows the newest month it checked.
- Revisit when: The app gets a server in India, or the government offers an official data service.

## D03 — Express and PostgreSQL with plain SQL

- Date and owner: 28 December 2026, project maintainer
- Status: Superseded in part. Express and PostgreSQL stay accepted. Prisma replaces plain SQL in [D10](#d10--prisma-for-the-database).
- Context: I work alone and must be able to explain and fix every part.
- Alternatives: Python with FastAPI for the server. Prisma for the database, which is in my class material.
- Choice and reason: Express, and plain SQL with `pg`. Plain SQL and Prisma both passed all 13 checks in [test 3](TECH_STACK.md#test-3-plain-sql-or-prisma-done-on-28-december-2026), so I took the one I already know. I have used React, Express and PostgreSQL, but not Prisma. The matching rules gave almost the same results in JavaScript and in Python, so the language does not decide it.
- Consequences: Nothing new to learn before I start. I write table changes by hand, and I have to avoid two traps with saves and dates.
- Revisit when: I learn Prisma, or the tables change often. I looked at it again on the same day, see D10.

## D04 — Fixed rules decide a match

- Date and owner: 28 December 2026, project maintainer
- Status: Accepted on 29 December 2026
- Context: A wrong "failed" scares a family. A missed one leaves them without a warning.
- Alternatives: Compare only the batch number, or let an AI model decide.
- Choice and reason: The batch number, maker and medicine must all match. Batch numbers repeat: on the 12 lists, 5 of them belong to more than one maker. One maker even used the number TST2301 for five injections. Fixed rules give the same answer every time, and I can explain each result.
- Consequences: Unusual spellings come out as "not sure", and the keeper has to look again.
- Revisit when: "Not sure" comes up often with real strips.

## D05 — Photo reading is in version 1, and typing is the backup

- Date and owner: 28 December 2026, updated on 29 December 2026, project maintainer
- Status: Accepted on 29 December 2026
- Context: Typing small print takes long, above all for older people. I have no money for a paid reader. People have complained that strips are too shiny to read ([facts](REQUIREMENTS.md#problem)).
- Alternatives: Typing only, or a paid AI vision model from the start.
- Choice and reason: Test the free Tesseract.js first. The keeper confirms every field, because one wrong character can hide a failed batch.
- Consequences: The free reader may do badly on shiny strips. I need about 50 strip photos to know, and a few photos of boxes and bills to compare.
- Revisit when: It reads fewer than 40 of 50 batch numbers right (N02).

## D06 — Browser notifications first, email later

- Date and owner: 28 December 2026, project maintainer
- Status: Accepted on 29 December 2026
- Context: The family must hear about a ping without opening the app, and I can spend Rs 0.
- Alternatives: Email, SMS or WhatsApp.
- Choice and reason: Browser notifications have no cost for each message, and I can try them on my own computer.
- Consequences: People must allow them. On an iPhone the app must be on the Home Screen first. Every alert also stays in the app.
- Revisit when: Pings don't arrive in the test with five homes.

## D07 — One shared account for each home

- Date and owner: 28 December 2026, project maintainer
- Status: Accepted on 29 December 2026
- Context: The whole family should get the pings.
- Alternatives: A separate sign-in for each member.
- Choice and reason: One account is the smallest thing that works for a family.
- Consequences: The family shares one password, and the app can't tell who changed what.
- Revisit when: Two of the five homes ask for separate sign-ins.

## D08 — Save a cut strip, but never guess

- Date and owner: 28 December 2026, updated on 29 December 2026, project maintainer
- Status: Accepted on 29 December 2026
- Context: A full strip and its box both show the batch number and the expiry date ([facts](REQUIREMENTS.md#problem)). The chemist cuts the strip and keeps the part with the expiry date, so a cut piece can lose them. Without the batch number, no failed batch can be found.
- Alternatives: Refuse a strip with missing details, or guess the date from the batch number.
- Choice and reason: Save it as "not readable" and help the keeper find the detail later, on the box or the bill (F11). A guess could tell a family something wrong, and a batch number alone can't give the date.
- Consequences: A cut strip gets no pings until the details are added. The app tells people to take the photo before the strip is cut. A bill may leave out the batch number or the maker, and without the maker the app can only ask for it (D13).
- Revisit when: I know how many strips at home still show both details.

## D09 — The first demo runs on my own computer

- Date and owner: 28 December 2026, project maintainer
- Status: Accepted on 29 December 2026
- Context: For now I spend Rs 0 and don't test on phones.
- Alternatives: A free hosting plan, or a paid server in India.
- Choice and reason: Everything runs in one place, the government page opens from here, and browsers allow notifications on localhost.
- Consequences: Nobody else can use the app yet.
- Revisit when: Version 1 is ready for five homes.

## D10 — Prisma for the database

- Date and owner: 28 December 2026, project maintainer
- Status: Accepted. It replaces the plain SQL part of [D03](#d03--express-and-postgresql-with-plain-sql).
- Context: I had chosen plain SQL mostly because I already know it. That reason was about me, so I looked again at which one is better for the app.
- Alternatives: Plain SQL with `pg`. I did not test Drizzle or Knex.
- Choice and reason: Prisma. It passed the same 13 checks as plain SQL, and the whole monthly job ran right with the real lists ([test 3](TECH_STACK.md#test-3-plain-sql-or-prisma-done-on-28-december-2026)). It keeps days right by itself, saves a medicine and its dates together in one step, and writes table changes for me. The code that saves and finds medicines took 43 lines instead of 94.
- Version: Exactly 7.10.1, which is the one I tested. My class uses 6.19.0, but the last update of version 6 is from April 2026. The newest, 8.0.1, is from 22 December 2026 and not tested. The same database code ran on 6 and 7. Only the setup differs: version 7 needs a `prisma.config` file and the package `@prisma/adapter-pg`.
- Consequences: Less code to write, and its traps show an error or a warning. I have to learn Prisma first, and there is more to set up. The rules for saves, days and table changes are in the [engineering practices](BEST_PRACTICES.md).
- Revisit when: I can't explain the first save after I build it. Going back later means writing the database code again. The [scored comparison](TECH_STACK.md#scored-comparison-plain-sql-or-prisma) shows how close it is.

## D11 — React with Vite for the screens

- Date and owner: 29 December 2026, project maintainer
- Status: Accepted
- Context: The screens are private, and they show forms and lists that change often.
- Alternatives: Next.js.
- Choice and reason: React with Vite. Next.js mainly helps pages that search engines should read, and these screens will need a sign-in.
- Consequences: I set up the page routes myself. Vite runs inside the Express server, so one command starts everything at one address.
- Revisit when: The app gets public pages that people should find with a search engine.

## D12 — The app keeps 60 monthly lists, not 12

- Date and owner: 29 December 2026, project maintainer
- Status: Accepted
- Context: I had planned to load the last 12 lists. But a medicine may last up to 60 months after it was made ([Drugs Rules](https://cdsco.gov.in/opencms/resources/UploadCDSCOWeb/2022/drug_rules/Drugs%20Rules,%201945.pdf), rule 96, PDF pages 107 to 108). So a failed batch can still be at home long after its result came out.
- Alternatives: Keep 12 lists, or load every list since 2021.
- Choice and reason: 60 lists. On 29 December 2026, 2,938 listed batches had not expired yet. With only 12 lists the app would miss 632 of them, about 1 in 5. None of them was on a list older than 60 months.
- Consequences: The first load takes about 4 seconds. Later runs load only the newest 13 lists again. Each answer names the month of the list, so the keeper sees how old the result is.
- Revisit when: Checking gets slow, or a medicine with a longer life turns up.

## D13 — A box may stay empty, and the app asks only when it matters

- Date and owner: 29 December 2026, project maintainer
- Status: Accepted
- Context: I left the maker empty and got "Not sure, please check again". Nothing was wrong with what I had typed. One box was only empty.
- Alternatives: Make every box required, or keep "not sure" for both cases.
- Choice and reason: Only the name and the batch number are always needed. An empty box never hid one of the 6,425 listed batches ([test 1](TECH_STACK.md#evidence)). The app asks for the maker or the main ingredient only when the batch number is on the list. A cut strip may not show them, and a required box would make people guess or give up. The [official side-effect form](https://ipc.gov.in/images/ADR-Reporting-Form1.3.pdf) also says "if known" for the maker and the expiry date.
- Consequences: There is one more answer, "One detail is missing". It stays open when the detail is not on the strip, the box or the bill.
- Revisit when: People leave boxes empty that they could have read.

## D14 — The app goes online with Vercel and Neon

- Date and owner: 29 December 2026, project maintainer
- Status: Proposed. It waits for CDSCO's permission, and would then replace D09.
- Context: Others should be able to open the app, and it should still cost Rs 0. Step 1 saves nothing that people type, so no personal data goes online.
- Alternatives: AWS Amplify, Render or Netlify.
- Choice and reason: Vercel runs [Express apps](https://vercel.com/docs/frameworks/backend/express), and my test gave the same answers as on my computer ([test 6](TECH_STACK.md#evidence)). Neon keeps the PostgreSQL database and [wakes it up by itself](https://neon.com/docs/introduction/scale-to-zero).
- Why not AWS Amplify: The new version puts the app and PostgreSQL in one place. But its [guide](https://docs.aws.amazon.com/amplify/latest/userguide/frameworks.html) does not name Express, so I would have to write my server again. Its free database also [stops after 7 days without use](https://docs.aws.amazon.com/amplify/latest/userguide/backend-capacity.html), until I start it with a command.
- Why not Render or Netlify: A free app on Render [sleeps after 15 minutes](https://render.com/docs/free) and needs about a minute to wake up. On Netlify all my sites share [one monthly limit](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/), so this app could take the others offline.
- Consequences: It is free only for [personal or non-commercial use](https://vercel.com/legal/terms). Every push to `main` goes live. New lists still come from my computer (D02).
- Still open: CDSCO [asks for permission](https://cdsco.gov.in/opencms/opencms/en/Copyright-Policy/) before its content is copied. This rule is on its main site, and the page with the lists has no rule of its own. About links, [one page](https://cdsco.gov.in/opencms/opencms/en/terms_conditions/) allows them and [another](https://cdsco.gov.in/opencms/opencms/en/Hyperlink/) wants permission. So I have to ask about both. Until then the demo stays on my computer. The repository has no lists in it, only pictures with made-up medicines.
- Also open since 30 December 2026: Step 2 is ready, so the app saves health details now. The [roadmap](ROADMAP.md#before-it-goes-online) lists what it needs before it goes online.
- Revisit when: The app earns money, or CDSCO answers.

## D15 — Our own sign-in, with nothing new to install

- Date and owner: 30 December 2026, project maintainer
- Status: Proposed. It is built in step 2.
- Context: Each home has one shared account (D07). The app sends no emails, and I can spend Rs 0.
- Alternatives: Google sign-in, a sign-in package, or a signed token (JWT) instead of a session in the database.
- Choice and reason: Email and password, with what Node.js already has. Only an Argon2id hash of the password is saved, with the settings that [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) names first. It was faster than scrypt and needed much less memory ([test 7](TECH_STACK.md#evidence)). A password needs 15 characters and nothing else, because [NIST](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/) asks for that when the password is the only check. Three words are enough. The sign-in itself is a row in the database, so signing out works at once. A JWT would stay valid until its end date.
- Consequences: It needs Node.js 24.7 or newer. A sign-in lasts until 90 days after the last visit, because people open this app rarely. After 10 wrong passwords in 15 minutes, the account has to wait. The app can't send a new password yet, so a forgotten one locks the home out. The page for a new account shows if an email already has one.
- Revisit when: The app goes online. The [roadmap](ROADMAP.md#before-it-goes-online) lists what is missing for that.

## D16 — The list result is worked out at each visit

- Date and owner: 30 December 2026, project maintainer
- Status: Proposed. It is built in step 2.
- Context: The plan had a table called `matches`, which keeps the result of each medicine.
- Alternatives: Save the result, and work it out again when a medicine or a list changes.
- Choice and reason: Work it out each time the list of medicines is opened. A new list or a better rule then counts at once, and an old result can't stay by mistake. It is fast enough ([test 7](TECH_STACK.md#evidence)).
- Consequences: One table less. The failed-batch ping in step 5 has to go through all saved medicines when a new list comes.
- Revisit when: A list takes longer than 2 seconds (N03), or step 5 needs the saved matches.

## D17 — The app sends the pings itself

- Date and owner: 1 January 2027, project maintainer
- Status: Proposed. It is built in step 3.
- Context: D06 chose browser notifications. The push services of Google, Apple, Mozilla and Microsoft bring a ping to a closed page. Its text must be locked for that one browser ([RFC 8291](https://www.rfc-editor.org/rfc/rfc8291)), and a signature shows who sent it ([RFC 8292](https://www.rfc-editor.org/rfc/rfc8292)).
- Alternatives: The package [`web-push`](https://github.com/web-push-libs/web-push), which needs four more packages. Or a ping without text. To find the right day, the computer's own scheduler.
- Choice and reason: About 90 lines of my own in `push.js`, with the crypto that Node.js already has, so there is nothing new to install. They give the same bytes as the example in the standard, and the pings arrive in real Chrome ([test 5](TECH_STACK.md#evidence)). A ping without text could not say which medicine expires. A timer inside the app finds the right day. It needs no setup, and the database runs only together with the app anyway.
- Time of day: Once an hour, from 9 in the morning to 9 in the evening in India. Nobody wants a ping at midnight, when the new month starts.
- Consequences: I have to understand this code and keep it right myself. Each phone or computer has to turn pings on once. If the app is off on the day of a ping, the ping comes when the app runs again.
- Revisit when: A push service refuses my pings, or the app goes online. There it needs a daily job at the host instead of the timer.
