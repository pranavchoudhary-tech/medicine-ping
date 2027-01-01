# Roadmap

## Foundation

- [ ] Agree on users, requirements and release boundaries. Drafted. I still have to review it, and my teacher has to approve the idea.
- [x] Review data design and technology trade-offs. D01 to D13 are accepted in the [decision log](DECISIONS.md).
- [x] Commit all ten Markdown files and verify the commit.

## First release

The keeper adds a medicine, gets the expiry ping, marks it finished, and still gets the failed-batch ping with the dates it was taken. This covers F01 to F11 in the [requirements](REQUIREMENTS.md).

### Must have

| Feature | What breaks without it |
|---|---|
| Sign in and keep homes apart (F09) | Anyone could see a family's medicines |
| Add a medicine by photo, with typing as the backup (F01, F02) | The app has nothing to watch. Typing small print takes long, above all for older people, so they may stop after one strip (assumption) |
| Complete a cut strip (F11) | A strip without its batch number or date is never watched |
| Expiry ping (F03) | People lose the reason to start |
| Load the lists and check a batch (F05, F06) | No failed batch is ever found |
| Failed-batch ping (F07) | The family has to search the list every month |
| Dates of use, and finished medicines (F04, F08) | A late result can't say when the medicine was taken. This is the part I add |
| Delete my data (F10) | Health details would stay when the family wants them gone |

### Not in the first release

| Priority | Feature | Why not now |
|---|---|---|
| Should have | A separate sign-in for each family member, the opening date for drops and syrups, the "spurious" list, email as a backup for pings | Important, but version 1 works without them |
| Could have | A page for the doctor, a monthly note ("5 medicines checked, no match found"), QR code reading, bill photos | Useful if time remains |
| Won't have this release | WhatsApp, more languages, notices from single states, old-age homes, a stock check for chemists, a finder for cheaper medicines | Each one is a big piece of work on its own |
| Never | A medical chatbot, warnings about mixing medicines, money from medicine makers, selling health data | They could harm people or their trust |

### One-minute demo

Sample data only:

- 0 to 20 seconds: take a photo of a sample strip, "Demo Syrup", that expires this month. Check the details and save it as "kept for later".
- 20 to 30: the expiry ping arrives.
- 30 to 40: open "Demo Tablet 40" by "Sample Pharma", batch DEMO123, 30 tablets, 1 a day from 3 October 2026, already finished.
- 40 to 50: load a sample list that contains batch DEMO123.
- 50 to 60: the ping arrives with the dates 3 October to 1 November 2026.

### Build order

1. Load the lists and check a batch (F05, F06). Done on 29 December 2026 for a batch that is typed in. Saved medicines are checked from step 2 on.
2. Sign in, and add a medicine by typing (F09, F01, F11). Done on 30 December 2026.
3. Expiry ping (F03). Done on 1 January 2027.
4. Dates of use and "Finished" (F04, F08).
5. Failed-batch ping (F07).
6. Photo reading (F02).
7. Delete my data (F10), then test with five homes.

After step 5 the whole idea already works with typing.

### Version 1 is complete when

- the one-minute demo works from start to end
- every failure case in the requirements has been tried
- three of five homes add their medicines without help and want to keep the app

## Later versions

| Feature | Benefit | Evidence I need first |
|---|---|---|
| Separate sign-ins | Nobody shares a password | Two of the five homes ask for it |
| Opening date for drops and syrups | Some go off soon after opening, long before the printed date | Homes keep opened drops or syrups |
| The "spurious" list | The same check covers more entries | A test of its format, because some field names differ |
| Email as a backup | A ping still arrives when notifications are blocked | Pings that did not arrive in the five homes |
| A page for the doctor | Shows the same details as the official side-effect form | One doctor or chemist says it helps |
| Monthly note | Shows that the app is still checking | People forget the app, because failed batches are rare |
| QR code reading | One scan gives the maker, batch number and expiry date | Packs at home have a code, and my phone can read those details from it |
| Bill photos | One photo could fill in several medicines | Test 4 shows that bills are easier to read than strips, and real bills name the maker |
| Anything under "Won't have" | Reaches more people | Five homes have used version 1, and more than one asks for it |

## Before it goes online

- Ask CDSCO if I may show its entries (D14).
- Check India's data protection rules. Since step 2 the app saves health details.
- Build "Delete my data" (F10), and a way to set a new password (D15).
- Limit how many new accounts one visitor can make, and refuse common passwords (D15).
- Start the pings with a daily job at the host. Vercel's free plan [allows one run a day](https://vercel.com/docs/cron-jobs/usage-and-pricing).
- Put a real contact address into `push.js`, and limit how many test pings a home can send (D17).
- Explain on an iPhone how to add the app to the Home Screen, because pings work only from there.
- Give a home a way to stop the pings on a phone that is lost or sold.

India's guidance on medical software from July 2026 is for software with a medical purpose. Software that only stores or shows data is outside it, by [this summary](https://natlawreview.com/article/code-compliance-decoding-indias-medical-device-software-guidance). I still have to read the guidance itself.
