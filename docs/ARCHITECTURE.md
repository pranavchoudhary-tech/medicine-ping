# Architecture and data

Built so far: the list script, the two list tables and the check of a typed batch (step 1 of the [build order](ROADMAP.md#build-order)). Everything else here is still a plan.

## User journey

The keeper wants to know in time when a medicine can't be used → adds a medicine and confirms the details → sees its expiry date and list result → gets a ping later, even after the strip is finished.

## Parts

```
Browser          --- medicine details, request ID --->  Express server
Browser          <-- saved medicine, list result -----  Express server
Express server   --- reads and writes with Prisma --->  PostgreSQL
List script      <-- monthly lists -------------------  government page
List script      --- lists, secret key -------------->  Express server
Express server   --- ping text ---------------------->  push service  --->  phone or computer
```

| Part | Its job |
|---|---|
| Browser | Shows the screens, catches empty fields early and keeps the draft |
| Express server | Sends the screens, checks who is signed in, checks every field again and decides the list result. All its data addresses start with `/api` |
| PostgreSQL | Keeps homes, medicines, dates, lists and alerts |
| List script | Runs on a computer in India, because the government page does not open everywhere (D02 in the [decision log](DECISIONS.md)) |
| Daily job | Sends expiry pings, checks every medicine again and retries pings that failed |
| Push service | Belongs to the browser maker. It carries the ping to the phone or computer |

The server keeps the list entries in memory and reads them again only after a list was saved.

The app is not online yet (D14). There, Vercel will send the screens and run the Express server as one function, `api/index.js`. PostgreSQL will be at Neon. Both will be in Singapore, so they are close to each other.

## Request path

Checking a batch (built):

1. Client: one form has the name, main ingredient, maker, batch number and expiry. Only the name is needed. The button shows "Checking…" while it waits. As soon as a detail changes, the old answer goes away.
2. API: `POST /api/check` checks the fields again. An impossible expiry gets `400` with the field name. If no list is loaded, the answer is `503`.
3. Rules: the server compares the medicine with every entry on the lists. That takes less than 0.05 seconds.
4. Response: the result, the exact words, which lists were checked, and the official entry next to what was typed. Nothing is saved.

Saving a medicine:

1. Client: the "Add a medicine" screen has the name, ingredient, strength, maker, batch number, made month and expiry. The keeper picks "kept for later" or "in use". For "in use" it asks for the person, first day, tablets and tablets a day. While it waits, the button shows "Saving…" and the draft stays. Errors show next to the field.
2. API: `POST /api/medicines` gets the fields and a request ID made by the browser. The server takes the home from the sign-in, never from the form. Then it checks every field again.
3. Storage: one transaction saves the medicine, its period of use and its matches with the list. All are saved, or none.
4. Response: `201` with the medicine, its expiry date and its list result. Only then does the screen say "Saved".

| What goes wrong | Answer | What is stored |
|---|---|---|
| Not signed in | `401`, sign in first | Nothing |
| A field is missing or impossible | `400` with the field name | Nothing |
| The database fails | `500`, try again | Nothing. Everything is undone |
| The reply gets lost after the save | The next try with the same request ID gets `200` and the first medicine | One medicine |

A failed save and a lost reply look the same to the keeper. The request ID tells them apart. If the medicine is there, the server returns it. If not, the server saves it now.

Loading the government lists:

1. Client: the first time, the list script downloads the last 60 monthly lists (D12 in the [decision log](DECISIONS.md)). After that it runs once a day at most. It takes the newest 13 again, because old lists can change later ([evidence](TECH_STACK.md#government-list)), and any month the app doesn't have. The newest month can still be empty, so the script skips it.
2. API: `POST /api/lists` gets one month and a secret key. The server checks the key, the field names and the number of entries.
3. Storage: one transaction for each month saves new entries and marks missing ones as removed. If more than half of a list is suddenly gone, everything is undone. From step 5 on, the same transaction also checks every saved medicine, and saves the matches and alerts.
4. Response: the number of new and removed entries. A wrong key gets `401` and a wrong format gets `400`. In both cases the last good list stays.

Pings go out only after the save. If one can't be sent, the alert stays in the app and the next daily run tries again.

## One server rule and how I would debug it

The server says "failed" only when the batch number, maker and medicine all match one entry on the list. If nothing is different and a box was only left empty, it asks for that detail. It compares the cleaned batch number, the first main word of the maker, the main words of the medicine and the expiry month. The full table is in [requirements](REQUIREMENTS.md#matching-rules).

- It can miss a listed batch, because the text was cleaned wrongly. I would print both cleaned batch numbers and compare them letter by letter.
- It can name the wrong medicine. I would print all the comparisons for that entry, and add the case to the tests before I change the rule.

## Data model

| Entity | Primary key | Foreign keys | Constraints |
|---|---|---|---|
| homes | id | none | Email is required and unique. Only a hash of the password is stored. The date of consent is required |
| people | id | home | A nickname such as "Papa" is required and unique inside a home. No real names |
| medicines | id | home | Name and request ID are required. Home + request ID is unique. Optional: ingredient, strength, maker, batch number, made month and expiry month. Status is "kept", "in use" or "finished". A version number goes up with each change |
| use_periods | id | medicine, person | First day is required. Tablets and tablets a day are optional. The last day is "about" or "confirmed" |
| list_months | id | none | The month is required. Month + sample is unique, so the sample list for the demo never mixes with a government list |
| list_entries | id | list month | Every official field as printed. A key made from all fields is unique in its month, so loading a list twice adds nothing. The removed date is optional. The cleaned batch number is not stored, so a better rule also works for old entries |
| matches | id | medicine, list entry | Medicine + entry is unique. The result is "failed", "detail missing" or "not sure" |
| alerts | id | home, medicine | Medicine + kind + month is unique. The sent date and seen date are optional |
| devices | id | home | The push address is required and unique. It is deleted when the phone signs out |

One home has many people, medicines, alerts and devices. One medicine can have many periods of use. One list month has many entries. One medicine can match several entries, and one entry can match medicines in many homes, so `matches` links the two.

Changes at the same time:

- Two saves with the same request ID: the unique rule keeps one medicine, and both get it back.
- Two phones correct the same medicine: each change carries the version it started from. The second one gets `409`, and the page shows the newest details.
- A list loads while a medicine is being saved: the daily job checks every medicine again, so none is missed.

Must be saved as one unit: a medicine with its period of use and its matches.

Deletion rule: "Delete my data" removes the home and everything that belongs to it in one transaction. Government entries stay, because they hold nothing about a home.

Privacy rule: a home can read only its own rows, and the home always comes from the sign-in. The photo is deleted after the keeper confirms the details. If an outside service ever reads the photo, the app says so before the first one is sent.

## One example record

| Table | Row |
|---|---|
| homes | 1, demo@example.com |
| people | 3, home 1, "Papa" |
| medicines | 12, home 1, Demo Tablet 40, Sample Pharma, DEMO123, expiry 12/2027, finished |
| use_periods | 20, medicine 12, person 3, 3 October to 1 November 2026, confirmed |
| list_entries | 501, sample list, DEMO123, Sample Pharma |
| matches | 7, medicine 12, entry 501, failed |
| alerts | 9, home 1, medicine 12, failed batch, sent |

From these rows I can say who took the failed batch, on which days, and which official record named it.
