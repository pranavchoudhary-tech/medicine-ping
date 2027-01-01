# Technology choices

Choices with a number are in the [decision log](DECISIONS.md), with their status. The others are proposals until I build that part. Installed so far: Express 5.3.0, Prisma 7.10.1, React 19.3.1 and Vite 8.4.6, with Node.js 24 and PostgreSQL 16. The exact versions are in `package.json`.

| Layer | Requirement | Options | Choice | Trade-off |
|---|---|---|---|---|
| Frontend | Private screens with forms and lists that change often | React with Vite, or Next.js | React with Vite (D11) | I set up the page routes myself |
| Backend | Check the sign-in, check fields, decide a match | Node.js with Express, or Python with FastAPI | Express (D03) | I must keep the files and checks in order myself |
| Database | Homes, medicines, dates and list entries are linked | PostgreSQL, or SQLite | PostgreSQL (D03) | One more program to run |
| Database access | Save a medicine, its dates and its matches together | Plain SQL with `pg`, or Prisma | Prisma (D10) | I have to learn it, and it installs much more |
| Sign-in | A home sees only its own medicines | Email and password, or Google sign-in | Email and password, stored only as a hash (D15) | I must look after passwords |
| Photo reading | Read the maker, batch number and dates from a strip or a box | Tesseract.js, which is free, or an AI vision model, which can cost money and sends the photo out | Test Tesseract.js first (D05) | It may read shiny strips badly |
| File storage | A photo is read only once | Keep the photo, or delete it | Delete it after the keeper confirms | I can't look at it again later |
| Pings | Reach the family with no cost for each message | Browser notifications, or email | Browser notifications (D06), sent with my own code (D17) | On an iPhone they work only after the app is added to the Home Screen |
| Government list | The page does not open from other countries | A script on my computer, or a paid server in India | A script on my computer (D02) | No new list while it is off |
| Hourly job | Pings on the right day in India time | The computer's own scheduler, or a timer inside the server | A timer inside the server (D17) | It runs only while the app runs. A missed day is caught up at the next start |
| Hosting | Others can open the app for Rs 0 | Vercel, AWS Amplify, Render or Netlify | My computer for now (D09). Vercel, with the database at Neon, when CDSCO agrees (D14) | Nobody else can use it yet |
| Testing | Wrong matches and mixed-up homes would hurt people | Node's built-in [test runner](https://nodejs.org/api/test.html), or Jest | Built-in test runner | Fewer extras |
| Error notes | See when a list or a ping fails | A log file, or a monitoring service | A log file without names, emails or medicines | I must look at it myself |

## Frontend

All screens except sign-in and the check of a batch are private, so search engines don't need to read them. That is the main thing Next.js would add. A phone browser can take the photo and show notifications, so version 1 needs no app store. The screens are sign-in, the medicine list with alerts on top, add a medicine, one medicine with its dates and official record, finished medicines, and settings.

The four states of the medicine list:

| State | What the screen says |
|---|---|
| Empty | "No medicines yet. Add your first one." |
| Loading | "Looking up your medicines…" |
| Success | The medicines with their expiry dates and results, and "Checked against the government lists from January 2022 to November 2026." |
| Failure | "We could not load your medicines. Please try again." |

## Database

The three questions it must answer most often:

1. Which medicines in this home expire this month?
2. Which saved medicines, in any home, have a batch number on the new list?
3. Who took this failed batch, and from which day to which day?

The rule that must always hold: one medicine never gets the same alert twice. A unique rule on medicine, kind and month keeps it.

PostgreSQL fits because the tables are linked, [unique rules](https://www.postgresql.org/docs/current/ddl-constraints.html) stop doubles, and a [transaction](https://www.postgresql.org/docs/current/tutorial-transactions.html) saves everything or nothing. I would go to SQLite if the app stays on one computer for good.

## Scored comparison: plain SQL or Prisma

Ratings go from 1 (poor) to 5 (strong). They come from [test 3](#test-3-plain-sql-or-prisma-done-on-28-december-2026), and they ask only which one is better for the app (D10).

| Question | Weight | Plain SQL | Prisma | What the rating rests on |
|---|---|---|---|---|
| Does it save several rows together or not at all? | 45% | 5 | 5 | Both passed every check |
| Does it stop mistakes? | 25% | 2 | 4 | The two traps of plain SQL stay silent. Prisma shows an error or a warning |
| Is it easy to change tables later? | 15% | 3 | 4 | Prisma writes the change for me, but its way to rename a column empties it |
| Is there little to learn and set up? | 15% | 5 | 2 | I know PostgreSQL, but not Prisma. 0.8 MB against 302 MB |
| Total out of 5 | 100% | 3.95 | 4.15 | |

My first draft had a fifth question, "Can I explain and fix it?", with 35%. Plain SQL won then, 4.35 to 3.40. I took the question out, because it was about what I know today and not about the app. The other four share its weight, and what I still have to learn counts in the last row.

The last weight is the least certain, because I don't know yet how long I need to learn Prisma. If it goes up to 30% and the first one drops to 30%, plain SQL gets 3.95 and Prisma gets 3.70. My choice does not survive that change. So the first save is my check: if I can't explain it, I go back while there is little code to write again.

## Evidence

### Test 1: matching rules. Done on 28 December 2026, again on 29 December 2026

Question: do the rules find failed batches without blaming another medicine? The first run used 12 lists. This one uses all 6,509 entries on the 59 government lists from January 2022 to November 2026, shortened to look like a strip. `npm run measure` repeats it in about 15 seconds.

| What I changed | Result |
|---|---|
| Nothing | 6,324 failed, 97 not sure, 4 with one detail missing, 84 can't check because the list has no usable batch number |
| Expiry date cut off | The same as above |
| Batch number cut off | None can be checked |
| Another medicine and maker with a failed batch number | 0 failed, 226 not sure |
| Maker left empty | 0 failed, 6,328 with one detail missing, 97 not sure |
| Main ingredient left empty | 1,261 failed because the list has the brand name, 5,112 with one detail missing, 52 not sure |
| Marketing company as the maker, and no ingredient | 0 failed, 6,425 not sure |
| Look-alikes mixed up in the batch number, such as 0 and O | All 6,361 not sure |
| One wrong character in the batch number | All 6,339 not sure |
| Another expiry month | 6,342 not sure, 52 can't check, 4 failed because the same batch is on the lists a second time with that date or without a date |

What the numbers mean:

- An empty box never hid a listed batch. Without the expiry date the answer stays the same. Without the maker or the main ingredient, the app finds the entry and asks for that detail (D13).
- Batch numbers repeat. 18 numbers on the lists belong to more than one product, and for 13 of them the expiry month is different too. Number 124 is on a vitamin capsule and on a syrup. So a batch number alone can't give the expiry date.
- The 101 batches that did not come out as "failed" have a reason. For 37 the maker is not clear, such as "Under Investigation". For 64 the name has no clear medicine word, such as "RL 500 ml".
- False alarms: each batch was also checked against all the other batches. None came out as "failed", and 12.6% came out as "not sure". This is the worst case, because failed batches often come in a row, such as PAK-640 and PAK-643.
- One shared main word is enough. On all 71 lists since January 2021, 278 pairs of entries have the same maker and batch number. In 261 pairs a main word is also the same, and all but 2 of them are the same medicine. In one of the 2 the expiry month is different, so the app says "not sure". In the other one both medicines are on the list.
- A known limit: 82 of 6,854 entries have a name that is broken in the middle, such as "Fexofenadin e". They can come out as "not sure".

The test used the text of the lists, not real strips.

### Test 2: opening the government page. Done on 28 December 2026

It opened from my computer and from one of two test servers in India. All 15 tries from other countries failed.

### Test 3: plain SQL or Prisma. Done on 28 December 2026

Question: which one saves and finds medicines without mistakes? The same work ran with `pg` 8.23.1, with Prisma 7.10.1, and with Prisma 6.19.0 from my class material. Each had its own empty PostgreSQL 16 database with six of the nine planned tables, and the real government list of November 2026.

| What was checked | Plain SQL with `pg` | Prisma 7 |
|---|---|---|
| 13 checks: a broken save, 20 taps on Save at once, two phones editing, another home's medicine, the same list loaded twice, the three questions above and more | 13 passed | 13 passed |
| Code that saves and finds | 94 lines | 43 lines |
| Table description, mostly written once | 23 lines | 78 lines |
| Find the saved batch numbers that are on a new list | One query | Two queries and a loop |
| 20 people opening their lists at once, database part only | 95 of 100 within 1 ms | 95 of 100 within 6 ms |
| Add a column | I write one line | It writes the line for me |
| Rename a column that holds 325 batch numbers | All 325 stay | It warns. If I say yes, all 325 are gone |
| What gets installed | 14 packages, 0.8 MB | 156 packages, 302 MB |

Prisma 6 also passed all 13. The other matching rules run in JavaScript with both tools, so the one query does not decide it.

Plain SQL has two traps, and both stay silent:

- `BEGIN` must go to one client and not to the pool, as the [node-postgres page](https://node-postgres.com/features/transactions) says. The wrong way looks fine with one save. With 20 broken saves at once, it left 8 half medicines.
- A saved 3 October went to the screen as 2 October, 18:30, because of India's time zone. Prisma kept the right day.

Prisma has two traps as well, but it shows an error or a warning:

- Two jobs saved the same new month at the same moment with `upsert`, and one of them stopped with an error. With `createMany` and `skipDuplicates`, both went through.
- To rename a column, it drops the old one with its data. With my own `RENAME COLUMN` line in the [migration file](https://www.prisma.io/docs/orm/prisma-migrate/workflows/customizing-migrations), all batch numbers stayed.

Neither tool helps if the medicine and its dates are saved in two separate calls. When the second call failed, a half medicine stayed every time, in both.

Then the whole monthly job ran in Prisma 7, with all nine tables, my matching rules, all 12 government lists and 2,000 sample medicines:

- It called 99 of 100 real failed batches failed. The other one was "not sure", because the list has an address instead of a maker. None of the 1,900 invented batch numbers was called failed.
- A second run added nothing twice, and a job that broke halfway left nothing of that month.
- One month took less than 0.2 seconds. Prisma stops a transaction after 5 seconds.
- "Delete my data" removed a home with all its rows and kept the government entries.

What others use: of the 40 most-starred JavaScript and TypeScript projects labelled `postgresql` or `postgres` on GitHub, I could read the database tool of 16. Prisma has 5, Drizzle 4, Knex 3, TypeORM 1, and 3 use plain SQL, such as [Parse Server](https://github.com/parse-community/parse-server) and [InsForge](https://github.com/InsForge/InsForge). So 13 of 16 put a tool on top of SQL.

I did not test Drizzle or Knex. The test scripts are not part of this commit.

### Test 4: photo reading. Not done

- Question: can [Tesseract.js](https://github.com/naptha/tesseract.js) read the batch number, and does it do better on a strip, a box or a bill?
- Setup: first a few full and cut strips, two boxes and one bill with the customer's details covered. Then about 50 strip photos without names. I don't have them yet.
- Trial: read each photo once, without corrections.
- Check: the batch number is exactly right on at least 40 of 50 strips.
- Below 40, I would look at D05 again. If boxes or bills work much better, the app should ask for those first.

### Test 5: pings on my computer. Done on 1 January 2027

- Question: does a ping arrive when the app's tab is closed?
- Setup: the app on `http://localhost`, which browsers [treat as secure](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API), so nothing has to be hosted. Scripts used Chrome without a window, with Google's real push service and sample medicines.
- With the tab closed, I sent 10 pings. All 10 arrived within 3 seconds.
- With Chrome closed completely, I sent one ping, and did this twice. It waited at Google and arrived 3 seconds after Chrome started again.
- In one run my Wi-Fi stalled. Pings came late, and two did not get to Google at all. The server notices this and tries again in the next run.
- A new browser profile needed 5 to 42 seconds for its first address at Google. So the page says that the first time can take a minute.
- While Do Not Disturb or another Focus mode is on, macOS holds the pings back.
- Not tested: a phone, Firefox, Safari and Edge. On an iPhone, the app must be on the [Home Screen](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) first.

### Test 6: going online. Done on 29 December 2026

- Question: does the app give the same answers on a host, and how long do people wait there?
- Setup: I built the project with Vercel's own tool, without an account. A small server then ran only the files from that build, with an empty database.
- The list script sent all 59 lists over https. All 502 strips I checked got the same answer as from the app on my computer. A wrong key was refused.
- Before, every check read all 6,510 entries, about 2.5 MB. Neon's free plan [stops at 5 GB a month](https://neon.com/docs/introduction/plans), so after about 2,000 checks. Now the entries stay in memory, and only the first check reads them. Each one after that needs about 8 KB.
- Waiting time: I opened 24 public Express projects on each host, once each. 22 answered on both. On Render, 9 of the 22 needed 14 to 48 seconds. On Vercel, all 22 answered within 4 seconds.
- Not tested: the real Vercel and Neon.

### Test 7: passwords and the list of medicines. Done on 30 December 2026

Question 1: which hash for passwords fits a small server? Both are part of Node.js 24.15, and both ran with the settings that OWASP names.

| What was measured | Argon2id | scrypt |
|---|---|---|
| One password | 25 ms | 174 ms |
| 20 passwords at once | 283 ms | 994 ms |
| Most memory with 20 at once | 85 MB | 559 MB |

Question 2: is the list fast enough when each result is worked out again? 20 people at once with 20 sample medicines each opened their lists ten times, against all 6,510 entries. 95 of 100 lists came within 0.36 seconds, and N03 allows 2 seconds. One home with 200 medicines waited 0.18 seconds.

Both ran on my computer. The scripts are not part of this commit.

## Government list

The public page is [cdscoonline.gov.in](https://cdscoonline.gov.in/CDSCO/viewPublicNSQDrug). It needs no sign-in or key.

| What | Address |
|---|---|
| The months | `https://cdscoonline.gov.in/CDSCO/publicReportingMonths?year=2026&tab=nsq` |
| One month | `https://cdscoonline.gov.in/CDSCO/filteredNsqDrugTable?month=NOV-2026&source=All&tab=nsq` |
| States marked pending | `https://cdscoonline.gov.in/CDSCO/statesPendingSubmission?month=NOV-2026` |

- Format: JSON, with the rows inside `aaData`. The text must be read as Windows-1252, not UTF-8.
- Fields: `str_product_name`, `str_brand_name`, `str_batch_no`, `dt_manufacturing_date`, `dt_expiry_date`, `str_manufactured_by`, `str_nsq_result` (the reason), `str_reporting_source`, `str_reported_by_lab_or_state` and `dt_reporting_month_year`.
- It is monthly, not real time. In 2026 a month's list came out around the 25th of the next month.
- It is late. 52% of the entries were listed 10 months or more after the medicine was made. But 63% still had 12 months or more before their expiry date, so a strip can still be at home when the result comes.
- 99.2% of the entries on the last 12 lists have the name, maker, batch number and both dates. 51% have no brand name, and on all lists since 2021 it is 80%. So the app needs the ingredient too.
- The field names are the same on all 71 lists since January 2021. Entries with an expiry date that is not over yet go back up to 60 months (D12).
- It is not complete. The page marks 17 to 26 states and union territories as pending each month, and only samples are tested. "Not on the list" never means "good".
- It can change later. A copy that another open project saved on 25 November 2026 has an April entry that is not on the page now.
- It is not an official data service. The script runs once a day at most, keeps our own copy, and stops with an error if the format changes.

## Tools I left out

| Tool | Simpler way for now | I would add it when |
|---|---|---|
| Redis | Read from PostgreSQL | A page I measured stays slow with the right index |
| WebSockets | Load the page again. A ping says when something is new | People need changes within seconds |
| Kafka and microservices | One app with clear modules | Parts must be released on their own |
| Elasticsearch and vector databases | Search by name, and fixed matching rules | People can't find a medicine in their own list |
| The package `web-push` | About 90 lines with the crypto in Node.js | A push service refuses my pings (D17) |
| Docker | Write down the versions and commands | Setup breaks on another computer |
| Redux | React's own state | Screens far apart change the same data |
| GraphQL | A few REST addresses | Different apps need very different data |
| AI to decide a match | Fixed rules | Never for "failed" (D04) |
