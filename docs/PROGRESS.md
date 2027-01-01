# Progress log

The newest entry comes first. Planned work is kept apart from finished work.

## 1 January 2027 — Step 3: the expiry ping

- Completed: Built step 3 of the [build order](ROADMAP.md#build-order). A home turns pings on once in each browser. A ping comes in the morning when the last month of a medicine starts, and one more when it has expired, also when the page is closed. A tap opens that medicine. Each medicine shows the day of its ping, and the ones in their last month now stand near the top of the list.
- Changed while building: The title of a ping is the name of the medicine, and the date is in the text below, because a phone cuts a long title. The first ping now also says what to do. Pings come only from 9 in the morning to 9 in the evening. A timer inside the app sends them, not the computer's own scheduler (D17).
- Evidence: All 90 tests pass, 24 of them are new. In real Chrome, with Google's push service, 10 of 10 pings came within 3 seconds while the page was closed ([test 5](TECH_STACK.md#evidence)). Scripts also tried the new box in all its states, at 15 widths from 320 to 1920 px, with only the keyboard, with two browsers of one home, and with another home in the same browser. A page from another website tried to turn pings on and off, and got nothing. Five mistakes came up this way, and they are fixed: a broken key was accepted, the keyboard lost its place after a test ping, old pings stayed on the screen after signing out, a long date did not fit on the smallest phone, and `npm start` did not tell Prisma about the new tables after an update.
- Still untested: A phone, and every browser other than Chrome. No ping has waited for a real first day of a month yet. The tests only set the clock.
- Blocker: My teacher still has to approve the idea and tell me the last date.
- Next action: I turn on pings in my own Chrome, and explain the new code in my own words. After that comes step 4, the dates of use.
- Related decisions: D06 and D17 in the [decision log](DECISIONS.md).

## 30 December 2026 — Step 2: sign in and my medicines

- Completed: Built step 2 of the [build order](ROADMAP.md#build-order). A home makes an account, and then adds, corrects and removes its medicines. Each one is drawn as its own strip, with its expiry date and its list result. What needs a look comes first. After a check, one button saves the same details, so nobody types twice.
- Changed while building: The strength and the made month are left out, because no rule uses them. For an empty box there is no extra tick. The app asks once and offers "Save without it". The list result is worked out at each visit and not saved (D16).
- Evidence: All 66 tests pass, 23 of them are new. Scripts also went through the app in a real browser: every page at five sizes from 320 to 1440 px, the whole way with only the keyboard, two phones that correct the same medicine, no connection, and a lost reply. A page from another website tried to read, add and delete medicines, and got nothing. A fresh copy of the folder installs and starts. One mistake came up this way: the page went blank when the sign-in ended during a correction. That is fixed. The numbers for speed are in [test 7](TECH_STACK.md#evidence).
- Still untested: A real phone, and other people using it.
- Blocker: My teacher still has to approve the idea and tell me the last date.
- Next action: I add the medicines at home, and explain the new code in my own words. After that comes step 3, the expiry ping.
- Related decisions: D15 and D16 in the [decision log](DECISIONS.md).

## 30 December 2026 — First real strip

- Completed: Checked the first real strip from home in the app. The details were read from two photos, one of each side, and typed in.
- What the strip shows: It is a cut piece, with places for 10 of its 15 tablets. The batch number and the expiry date are printed only along one row. The other row has neither, so a family that gets only that row can't know them.
- Evidence: The app said "Not on the list". I also searched all 6,509 entries for the brand name, the maker and the batch number, and found none of them. So the answer is right for these lists. Typing the details in 16 other ways, for example with the letter O instead of a zero, gave no false alarm.
- Still untested: The other medicines at home, photo reading in the app, and a real phone.
- Blocker: My teacher still has to approve the idea and tell me the last date.
- Next action: I check the other medicines at home the same way, and count how many still show both details.
- Related decisions: D04 and D08 in the [decision log](DECISIONS.md).

## 29 December 2026 — Ready to go online, after permission

- Completed: Compared four free hosts, and made the app ready for Vercel and Neon. The server keeps the lists in memory now, and `npm run lists online` sends them to the online app. Read CDSCO's copyright page: I have to ask before the app shows its entries online. Until then the repository shows the app, so the README has pictures now.
- Evidence: All 43 tests pass. A build with Vercel's own tool gave the same answers as my computer for all 502 strips ([test 6](TECH_STACK.md#evidence)). I searched the repository and its history for the batch numbers, makers and brand names from the lists. Only five batch numbers are in it, as examples.
- Still untested: The real host, and a real phone.
- Blocker: My teacher still has to approve the idea and tell me the last date.
- Next action: I ask CDSCO if I may show its entries online, and type in the strips at home.
- Related decisions: D14 in the [decision log](DECISIONS.md).

## 29 December 2026 — Empty boxes

- Completed: Accepted D13. Tried the app with an empty box and got "Not sure", which did not say what to do. Now the app names the missing detail, and a button goes to that box. "NA" or "not readable" counts as an empty box. Also looked up if one detail can give the others.
- Evidence: All 42 tests pass. An empty box never hid a listed batch ([test 1](TECH_STACK.md#evidence)). A batch number alone can't give the expiry date, but the QR code on a pack holds both. The sources are in the [requirements](REQUIREMENTS.md#problem).
- Still untested: Real strips, and how many packs at home have a QR code.
- Blocker: My teacher still has to approve the idea and tell me the last date.
- Next action: I type in the strips at home, and scan the codes on the packs with my phone to see what they show.
- Related decisions: D13 in the [decision log](DECISIONS.md).

## 29 December 2026 — Step 1: lists and check

- Completed: Accepted D02, D04 to D09, D11 and D12. Built step 1 of the [build order](ROADMAP.md#build-order): a script loads the government lists, and one screen checks a typed batch against them. Put the code on GitHub.
- Changed while building: The app keeps 60 lists instead of 12, because 12 would miss about 1 in 5 of the listed batches that have not expired (D12). Look-alikes such as 0 and O now count as the same character, but never give "failed". Before that, a letter O instead of a zero together with a missing ingredient gave "not on the list" for a listed batch.
- Evidence: All 37 tests pass. The app has 6,509 entries from 59 lists, as many as the government page. The matching rules ran on all of them ([test 1](TECH_STACK.md#evidence)). The screen was checked on a laptop size, on phone sizes down to 360 px, and with only the keyboard. A fresh copy of the folder installs and starts.
- Still untested: Real strips, a real phone, and any other computer. Nothing is saved for a home yet, and there are no pings.
- Blocker: My teacher still has to approve the idea and tell me the last date.
- Next action: I run it, type in the strips at home, and explain the code in my own words. After that comes step 2, sign in and add a medicine.
- Related decisions: D02, D04, D11 and D12 in the [decision log](DECISIONS.md).

## 29 December 2026 — Where the batch number is

- Completed: Asked someone who has a medical store where the batch number is. Checked the answer against the drug rules, a sample bill and the news. Changed F02, F11, D05, D08, the roadmap and test 4 to match. Put the planning files on GitHub. Ran the Prisma demo from class and saved my first row with it.
- Evidence: The facts and their sources are in the [requirements](REQUIREMENTS.md#problem).
- Still untested: I have not seen a real bill yet or counted the strips at home. Photo reading and pings are not tested. No app code exists.
- Blocker: None for the prototype. My teacher still has to approve the idea and tell me the last date.
- Next action: I start the prototype with step 1 of the [build order](ROADMAP.md#build-order). For test 4, I will ask for photos of one bill with the customer's details covered, a few full and cut strips, and two boxes.
- Related decisions: D05, D08 and D10 in the [decision log](DECISIONS.md).

Questions still open:

| Question | Who can answer | What I know so far |
|---|---|---|
| Which medicine had expired on 26 December, how long ago, and did we still need it? | Me | It was thrown away |
| How many strips at home still show the batch number and the date? | Me | 1 checked so far, a cut piece. One of its two rows shows both, the other shows neither. By the drug rules a full strip shows both |
| Does a real bill show the batch number, the expiry date and the maker? | The person with the medical store | They say that it has the batch number. The sample bill has no maker |
| If a finished batch fails later, would the dates help? | One doctor or chemist | My guess is sometimes. The official side-effect form asks for the same dates |
| Which ping would you want first? | Ten people who keep medicines at home | 0 of 10 asked. My own answer is expiry, because batch results come late |

## 28 December 2026 — Planning files

- Completed: Drafted all ten planning files. Tested the matching rules on the 12 government lists from December 2025 to November 2026. The test showed that some entries say "Not mentioned" instead of a batch number, so I added a rule for that. Tested plain SQL and Prisma with the same work. Chose plain SQL first (D03), then changed to Prisma, because it is better for the app (D10).
- Evidence: The ten files, and tests 1 to 3 in [technology choices](TECH_STACK.md#evidence).
- Still untested: Photo reading, pings, and anything with real families. No app code exists.
- Blocker: My teacher has to approve the idea and tell me the last date.
- Next action: I will look at the strips at home and write down how many still show the batch number and the expiry date. Then I update D08 and the README.
- Related decisions: D01 to D10 in the [decision log](DECISIONS.md).

## 27 December 2026 — Name and government list

- Completed: Chose the name Medicine Ping. Found the government's failed list and opened it without a sign-in.
- Evidence: The [public page](https://cdscoonline.gov.in/CDSCO/viewPublicNSQDrug).
- Still untested: Everything else.
- Next action: Decide if the expiry ping belongs to the main idea. Done on 28 December, see D01.
- Related decisions: D01.
