# Progress log

The newest entry comes first. Planned work is kept apart from finished work.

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
| How many strips at home still show the batch number and the date? | Me | Not counted. By the drug rules a full strip shows both |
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
