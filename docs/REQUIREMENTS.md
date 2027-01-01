# Requirements

In these files, the "failed list" is the monthly government list of medicines that are "Not of Standard Quality" (NSQ). CDSCO, the central drug office, publishes it. A batch is a group of medicine made together, and its number is printed on the strip and on the box.

## Problem

- User: the keeper, the person who looks after the medicines at home.
- Today: the keeper reads the date on the strip when a medicine is needed, and throws it away if it has expired. If the date is cut off, there is nothing to read.
- How often: sometimes 1 or 2 of our 2 to 4 medicines have expired. This is my estimate.
- Impact: I saw a medicine go to waste. Using one after its date, or from a failed batch, without knowing is the bigger worry, but that part is an assumption.

What I saw myself is in the [README](../README.md#the-problem).

Published facts:

- In a survey of 800 homes in Gujarat (2012 to 2014), 94% had medicines at home, and about 3% of those medicines had expired ([source](https://pmc.ncbi.nlm.nih.gov/articles/PMC5028514)).
- In a survey of 250 people in a village near Jaipur (published 2024), 72% had at least one unused medicine, and 51% said they kept unused medicines until they expired ([source](https://data.mendeley.com/datasets/8mfxrz324p)).
- By the drug rules, the batch number and the expiry date must be on the innermost pack, which is the strip for tablets, and on every pack around it ([source](https://cdsco.gov.in/opencms/resources/UploadCDSCOWeb/2022/drug_rules/Drugs%20Rules,%201945.pdf), rule 96, PDF pages 104 to 107). So a full strip has both.
- The chemists' association AIOCD said in April 2026 that cutting strips often hides the batch number and the expiry date ([source](https://medicaldialogues.in/news/industry/industry-perspective/pharmacies-deny-loose-tablets-govt-mulls-exact-prescription-quantity-drug-dispensing-aiocd-raises-concerns-168463)).
- In June 2025 a government committee discussed complaints that strips are too shiny to read, that the expiry date is printed too small, and that it tears off when a tablet is taken out ([source](https://medicaldialogues.in/news/industry/pharma/cdsco/unreadable-expiry-dates-generic-mix-ups-govt-panel-recommends-sub-committee-to-review-medicine-packaging-norms-151649)).
- A normal chemist's bill must show the medicine's name and quantity. Rule 65 does not ask for the batch number or expiry date on it, but the chemist's purchase records must show the batch number. For Schedule C, H and H1 medicines sold on a prescription, the chemist must also write down the maker, batch number and expiry date ([source](https://indiankanoon.org/doc/147665881/)).
- Billing programs often print more than the rule asks for. One [sample bill](https://busy.in/invoice-format/pharmacies/) has the batch number and the expiry date, but not the maker.
- Test results come late. Half of the failed batches were listed 10 months or more after they were made ([details](TECH_STACK.md#government-list)).
- India's official side-effect form for doctors and chemists asks for the maker, batch number, expiry date, date started and date stopped. The maker and the expiry date are marked "if known" ([source](https://ipc.gov.in/images/ADR-Reporting-Form1.3.pdf)).
- The maker keeps the records of each batch and must show them to a drug inspector ([source](https://cdsco.gov.in/opencms/resources/UploadCDSCOWeb/2022/drug_rules/Drugs%20Rules,%201945.pdf), rule 74, PDF page 68). I found no public page where a batch number gives the expiry date.
- The QR code or barcode on a pack must hold the name, maker, batch number and expiry date. So far only the top 300 brands need one. Vaccines and cancer medicines follow on 1 July 2027, and antimicrobials such as antibiotics on 1 July 2028 ([source](https://pib.gov.in/PressReleasePage.aspx?PRID=2277691)).

Assumptions:

| Assumption | How I will check it |
|---|---|
| Many strips at home have lost the batch number or the date | Look at the strips at home, then in five homes |
| The dates of use help a doctor | Ask one doctor or chemist. My guess is sometimes, not always. The official form supports it |
| The expiry ping is what makes people start | Ask ten people which ping they want first. So far I have only my own answer, which is expiry |
| Typing small print makes people stop | Watch five people add a medicine by photo and by typing |

## People

| Role | Action | Visible result |
|---|---|---|
| Keeper | Adds, corrects, finishes and deletes medicines | Each medicine shows its expiry date and list result |
| Family | Open the pings on phones signed in to the same home account | They see the same medicines and alerts |
| Me, running the app | Load the government lists | The number of new entries, or an error |
| Hourly job | Sends the pings that are due, and checks every medicine again | A ping arrives, and an alert is saved in the app |
| Doctor or chemist | Does not use the app. The family shows them the ping | None in version 1 |

## Functional requirements

### F01 Add a medicine

- As the keeper, I want to save a medicine with its name, maker, batch number and expiry date so that the app can watch it.
- Given I am signed in and each field is filled in or marked "not readable", when I save once, then one medicine appears in my list with its expiry date and list result.
- Failure case: a field is empty. The form names the field, keeps my draft and saves nothing. The name is always needed.

### F02 Read a photo

- As the keeper, I want the app to read a photo of the strip or the box so that I don't have to type small print.
- Given a clear photo, when I add it, then the fields are filled in and marked "please check". Nothing is saved until I confirm.
- Failure case: the photo is not clear. The app asks for another photo or for typing, and saves nothing.

### F03 Expiry ping

- As the keeper, I want a ping before a medicine expires so that I can plan for a new one.
- Given a medicine with expiry 03/2027, when it is the morning of 1 March 2027 in India, then the home gets one ping. On 1 April 2027 it gets one more, saying that it has expired.
- Pings come between 9 in the morning and 9 in the evening. If a medicine is already due when it is saved, or when pings are turned on, its ping comes at once.
- Failure case: the expiry date is not known. No ping is sent, and the medicine shows "Expiry date not known". If a ping can't be sent, the next run tries again.

### F04 Dates of use

- As the keeper, I want to save who takes a medicine and from when so that we can show a doctor the dates later.
- Given 30 tablets, 1 a day, from 3 October 2026, when I save, then the last day shows as about 1 November 2026.
- Failure case: tablets a day is 0 or empty, or the last day is before the first day. The form asks again and keeps my draft.

### F05 Load the government lists

- As the person running the app, I want to load the government lists so that saved medicines are checked against the newest one.
- Given the November 2026 list, which had 305 entries on 28 December 2026, when I load it, then 305 entries are saved and the app shows "Government lists from January 2022 to November 2026". Loading it again adds only new entries, and marks entries that have left the government page as removed.
- The first run loads 60 months (D12 in the [decision log](DECISIONS.md)). Later runs load the newest 13 again, and any month that is missing. If a month in between is missing, the range starts after it.
- Failure case: the format has changed, a month that had entries is suddenly empty, or more than half of its entries are gone. Nothing changes, the last good list stays, and I see an error.

### F06 Check a batch

- As the keeper, I want each medicine checked against the list so that I know if its batch failed.
- Given a saved medicine, when it is saved, corrected or a new list is loaded, then it shows one result from the [matching rules](#matching-rules) and which lists were checked.
- Failure case: the batch number is missing. The app says that it can't check. If the maker or the main ingredient was left empty and nothing else is different, it asks for that detail (D13). The result is never "failed" without them.

### F07 Failed-batch ping

- As the keeper, I want a ping when a batch I saved is on a new list so that I can show it to a doctor or chemist.
- Given a saved medicine, finished or not, when a new list contains its batch number, maker and name, then the home gets one ping. It opens the official record with the maker, batch number, expiry date, and first and last day of use.
- Failure case: the ping can't be sent. The alert still shows on the first screen, and the next run tries again. A "not sure" or "one detail is missing" result never sends a ping. It only shows on the first screen.

### F08 Finish a medicine

- As the keeper, I want to mark a medicine as finished so that its expiry pings stop.
- Given a medicine in use, when I tap "Finished", then it moves to the finished list with today as its last day, which I can change. It is still checked against new lists.
- Failure case: I tapped by mistake. "Undo" puts it back with its old dates.

### F09 Sign in and keep homes apart

- As the keeper, I want to sign in so that only my home sees our medicines.
- Given homes A and B, when A is signed in, then A sees only its own medicines.
- Failure case: A asks for a medicine of B. The answer is "not found", with no details. Nobody sees any medicine without signing in.

### F10 Delete my data

- As the keeper, I want to delete everything so that our health details don't stay in the app.
- Given I am signed in, when I confirm "Delete my data", then the account, people, medicines, dates and alerts are gone, and I can't sign in any more.
- Failure case: the delete stops halfway. Nothing is removed, and the app says so.

### F11 Complete a cut strip

- As the keeper, I want to add a missing batch number or expiry date later so that a cut strip can still be watched.
- Given a medicine with a field marked "not readable", when I add that detail, then the list is checked again at once and the expiry pings are planned. The app tells me where to look: the rest of the strip, the box and its QR code, the bill from that purchase, then the chemist.
- Failure case: the date is not possible, such as 13/2027. The form shows the right format and keeps the old value.

## Exact words

- Never say "safe", "fake", "genuine" or "100%".
- Never tell anyone to stop or change a medicine. Send them to a doctor or chemist.
- A failed test does not always mean a fake or dangerous medicine. Show the official reason, and let the doctor decide.
- Show which lists were checked with every result.

| When | The app says |
|---|---|
| Before a strip is cut | "Tip: take the photo before the chemist cuts the strip." |
| Ping when the expiry month starts | Title "Demo Syrup", text "Expires on 31 January 2027. If you still need it, please ask your chemist for a new one." |
| Ping when the expiry month is over | Title "Demo Syrup", text "Expired on 31 January 2027. If you still need it, please ask your chemist for a new one." |
| Test ping | Title "Test ping", text "This is a test. Your pings will look like this." |
| A check finds that it has expired | "Demo Syrup expired on 31 January 2027. If you still need it, please ask your chemist for a new one." |
| On the failed list | "This batch is on the government's failed list (November 2026). Please show this to your doctor or chemist today. Don't stop a medicine on your own." |
| Finished, then on the failed list | "A batch you finished is now on the government's failed list (November 2026). It was taken from about 3 October to 1 November 2026. Please show this to your doctor." |
| One detail is missing | "The batch number, medicine and expiry date are the same as on the government's failed list (November 2026). Please add the maker to be sure, because other medicines can have the same batch number. If you can't read that, look on the box or the bill, or ask your chemist." It names the details that are the same, and the ones that are missing. |
| Not sure | "A very similar entry is on the failed list. Please check the batch number, maker, name and expiry on your strip again." |
| Not on the list | "Not on the government lists from January 2022 to November 2026. This does not mean the medicine was tested or is good." |
| The entry was removed later | "This batch was on the government's failed list (April 2026), but it is not there now. We don't know why. Please ask your doctor or chemist." |
| On the sample list for the demo | "This batch is on the sample list for the demo. Please show this to your doctor or chemist today. Don't stop a medicine on your own." The entry itself says: "Sample data. This entry is made up and is not on the government's list." |
| No list is loaded | "No government list is loaded yet, so nothing can be checked. Please try again later." |
| No batch number | "We can't check this without a batch number. Please look on the box or the bill, or ask your chemist." |
| No expiry date | "Expiry date not known. Please look on the box or the bill, or ask your chemist." |
| In the list of medicines | "Expires on 31 January 2027". In that month also "If you still need it, please ask your chemist for a new one." After it, "Expired on 31 January 2027" and the same sentence. |
| In the list, when pings are on | "You get a ping on 1 January 2027." |
| Saving with an empty box | "You can't read the batch number? Look at the rest of the strip, the box and its QR code, or the bill from that purchase, or ask your chemist. You can also add it later." |
| Photo not clear | "We couldn't read this photo. Please try again or type the details." |

The titles above the answers are "On the failed list", "One detail is missing" (or "Two details are missing"), "Not sure", "No longer on the list", "Not on the list", "Can't check", and "Can't check yet" when no list is loaded. No answer gets a tick or a green box, because "not on the list" does not mean that a medicine is good.

## Matching rules

Clean the text first:

- Batch number: capital letters, only letters and numbers, and no "B.No.", "Batch No." or "Lot No." at the start. Words such as "Not mentioned", "NA" or "not readable" count as an empty box, here and in the lines below. One entry can hold two numbers or a note in brackets, so each part counts.
- Look-alikes: 0 and O, 1 and I or L, 5 and S, 8 and B, 2 and Z are easy to mix up on a shiny strip. They count as the same character, but then the result is never "failed".
- Maker: drop "M/s", "Mfg by", "Pharma", "Pvt", "Ltd" and similar words, and the address. Compare the first main word. J.M. is the same as JM. "Not mentioned" or "Under investigation" means that the maker is not known.
- Medicine: drop numbers, short words and words like "tablet", "sulphate" or "forte". One main word must match the product name or brand name on the list. Most entries have no brand name. If the entry has none and no ingredient was typed, the medicine is not known.
- One wrong letter is allowed in a word of 7 letters or more.

| Batch number | Maker and medicine | Expiry month | Result |
|---|---|---|---|
| Same | Both match | Same, or not known | On the failed list |
| Same | Both match | Different | Not sure |
| Same | Nothing is different, but the maker or the main ingredient was not typed | Same, or not known | One detail is missing |
| Same | Only one matches, or the list does not give the other one | Any | Not sure |
| Only look-alikes differ | At least one matches, or something is not known | Any | Not sure |
| One character is wrong | One matches, and the other one matches or is not known | Same, or not known | Not sure |
| Any of these | Neither matches | Any | Not on the list, because batch numbers repeat |
| Missing, or under 3 characters | Any | Any | Can't check |

Anything else is "not on the list". If several entries match, "failed" wins over "one detail is missing", and that wins over "not sure", and the closest number comes first. If the only entry that fits completely has been removed from the government page, the app shows the "removed later" words instead. Fixed rules decide the result, not AI (D04 in the [decision log](DECISIONS.md)). The test of these rules is in [technology choices](TECH_STACK.md#evidence).

## Date rules

- 03/2027 means 31 March 2027, because a printed month counts up to its last day (Drugs Rules, [Rule 96](https://indiankanoon.org/doc/144701207/)).
- Accept 03/2027, 03/27, MAR 2027, MAR.27 and 2027-03. Refuse a month above 12, or a year alone.
- All days are in India time. A medicine added after a ping day shows its message at once.
- Last day of use = first day + (tablets divided by tablets a day, rounded up) - 1 day. It says "about" until the keeper taps "Finished" or corrects it.
- One medicine can have more than one period of use.
- For syrups, drops and medicines taken only sometimes, ask only for the first and last day.
- For drops and syrups, also show "After opening, follow the label". Many eye drops must go 28 days after opening ([source](https://www.healthdirect.gov.au/out-of-date-medicines)).
- Never guess a missing date. A batch number alone cannot give the expiry date.
- Keep finished medicines until one year after expiry, then ask before deleting them.

## Quality and access

These are targets. N01 has been measured with the government's lists, not with real strips ([test 1](TECH_STACK.md#evidence)). N03 has been measured with sample medicines ([test 7](TECH_STACK.md#evidence)). N04 and N05 have tests in `tests/home.test.js`. N07 has been checked for every screen so far.

| ID | Target | How to check it | Why it matters |
|---|---|---|---|
| N01 Right match | Every listed batch with a usable number comes out as "failed", "one detail is missing" or "not sure", also with one wrong character. Another medicine from another maker never comes out as "failed" | `npm run measure`, on all lists that are loaded | A missed batch or a false alarm ends the trust |
| N02 Photo reading | The batch number is exactly right on at least 40 of 50 photos, before correction | Compare each result with the strip | One wrong character can hide a failed batch |
| N03 Speed | 95 of 100 list requests finish within 2 seconds | 20 people at once with 20 medicines each, on my computer | People leave a slow page |
| N04 Privacy | Home A never sees anything from home B | Sign in as A and ask for a medicine of B | Health details are private |
| N05 Reliability | A failed save leaves nothing half saved | Break the save after the medicine is written, then look at the tables | A half-saved medicine would never be checked |
| N06 Easy to use | 3 of 5 people add a medicine without help | Watch them and don't explain | The keeper has nobody to ask |
| N07 Easy to read | Text of 18 px or more, colour is never the only sign, and every action works with a keyboard | A screen 360 px wide, then only a keyboard | Older people will read it |
| N08 Cost | Rs 0 a month | Add up every service | I have no budget now |

Access:

- A home account can read and change only its own people, medicines, dates and alerts. Test: N04.
- The list script can add government lists with a secret key. It can't read any home. Test: send a list with a wrong key and expect a refusal.
- Nobody can change a government entry by hand.
- Before the first medicine is saved, the app explains in plain words what it stores and why, and asks for a clear yes. It saves the date of that yes. Only adults can make an account at first.

## Journey and recovery

The normal journey, with sample data:

1. The keeper signs in and adds "Demo Tablet 40" by "Sample Pharma", batch DEMO123, expiry 12/2027. "Papa" takes 1 a day from 3 October 2026, and there are 30 tablets.
2. The app shows that it expires on 31 December 2027, that the last day is about 1 November 2026, and that it is not on the government list.
3. The keeper taps "Finished" on 1 November 2026.
4. A sample list with batch DEMO123 is loaded.
5. The home gets one ping with the official record and the dates 3 October to 1 November 2026.

What happens when something goes wrong:

| Situation | What the app does | What the person sees |
|---|---|---|
| A field is empty | Saves nothing and keeps the draft | A message next to that field |
| The photo is blurred | Saves nothing | The "photo not clear" words above |
| The batch number or date is cut off | Saves it as "not readable" | Where to look for it (F11) |
| Save is tapped twice, or the reply gets lost | Uses the same request ID | The same medicine, once |
| Signed out in the middle | Keeps the draft | The sign-in screen, then the draft again |
| The database fails while saving | Undoes everything | "Not saved. Please try again." |
| The government page is down or has changed | Keeps the last good list and tells me | The newest month that was checked |
| The phone blocks notifications | Keeps the alert in the app | The alert on the first screen, and how to turn notifications on |
| The app is off on the day of a ping | Sends it as soon as it runs again | The ping, a little late |
| The phone or computer is off on that day | The push service keeps the ping for up to four weeks, and never longer than its text is true | The ping, when the browser runs again |

## Scope

- Required for v1: F01 to F11. Photo reading (F02) is built last, with typing as the backup.
- Deferred: separate sign-ins, opening dates, the "spurious" list, email, a page for the doctor, QR codes, WhatsApp, bill photos, more languages and old-age homes. The reasons, and when to look again, are in the [roadmap](ROADMAP.md).
