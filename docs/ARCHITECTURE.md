# Architecture and data

Built so far: steps 1 to 3 of the [build order](ROADMAP.md#build-order). That is the list script, the check of a typed batch, the sign-in, adding, correcting and removing medicines, and the expiry ping. The dates of use, the failed-batch ping and photos are still a plan.

## User journey

The keeper wants to know in time when a medicine can't be used → adds a medicine and confirms the details → sees its expiry date and list result → gets a ping later, even after the strip is finished.

## Parts

```
Browser          --- medicine details, request ID --->  Express server
Browser          <-- saved medicine, list result -----  Express server
Express server   --- reads and writes with Prisma --->  PostgreSQL
List script      <-- monthly lists -------------------  government page
List script      --- lists, secret key -------------->  Express server
Express server   --- locked ping -------------------->  push service  --->  phone or computer
```

| Part | Its job |
|---|---|
| Browser | Shows the screens, catches empty fields early and keeps the draft |
| Express server | Sends the screens, checks who is signed in, checks every field again and decides the list result. All its data addresses start with `/api` |
| PostgreSQL | Keeps homes, medicines, dates, lists and alerts |
| List script | Runs on a computer in India, because the government page does not open everywhere (D02 in the [decision log](DECISIONS.md)) |
| Hourly job | A timer inside the Express server. It sends the pings that are due, and tries again what failed. From step 5 on it also checks every medicine again |
| Push service | Belongs to the browser maker. It carries the ping to the phone or computer, and can't read it |

The server keeps the list entries in memory and reads them again only after a list was saved.

The app is not online yet (D14). There, Vercel will send the screens and run the Express server as one function, `api/index.js`. PostgreSQL will be at Neon. Both will be in Singapore, so they are close to each other. A timer can't run there, so the host has to start the job once a day.

## Request path

Checking a batch (built):

1. Client: one form has the name, main ingredient, maker, batch number and expiry. Only the name is needed. The button shows "Checking…" while it waits. As soon as a detail changes, the old answer goes away.
2. API: `POST /api/check` checks the fields again. An impossible expiry gets `400` with the field name. If no list is loaded, the answer is `503`.
3. Rules: the server compares the medicine with every entry on the lists. That takes less than 0.05 seconds.
4. Response: the result, the exact words, which lists were checked, and the official entry next to what was typed. Nothing is saved.

Signing in (built):

1. Client: a new account goes to `POST /api/home`, with an email, a password and the yes to "What we keep, and why". A known one goes to `POST /api/home/sign-in`.
2. API: the server compares the password with its hash. After 10 wrong ones in 15 minutes the answer is `429`, also for the right one.
3. Storage: the server makes a random key and saves only a hash of it in `sessions`.
4. Response: the browser gets the key as a cookie. Scripts can't read it, and other websites can't use it. Signing out deletes the row, so an old copy of the cookie is worth nothing.

Each request for a medicine first looks up the home from this cookie, and every query has that home in it. A medicine of another home gives `404`, as if it did not exist.

Saving a medicine (built):

1. Client: "Add a medicine" has the same five boxes as the check. After a check, one button takes them over, so nobody types twice. If a box is empty, the app says where to look and offers "Save without it". While it waits, the button shows "Saving…" and the draft stays, also when the sign-in ends in the middle.
2. API: `POST /api/medicines` gets the fields and a request ID made by the browser. An empty box is `null` when the keeper can't read it. The server takes the home from the sign-in, never from the form. Then it checks every field again.
3. Storage: one row, so it is saved completely or not at all.
4. Response: `201` with the ID. The page then loads the list with `GET /api/medicines`. The server works out each result from the lists (D16), and only then the screen says "Demo Tablet 40 is saved."

The first plan also asked for the strength and the made month. I left them out, because no rule uses them and typing takes long. In step 4 the keeper also picks "kept for later" or "in use". For "in use" the screen asks for the person, first day, tablets and tablets a day.

| What goes wrong | Answer | What is stored |
|---|---|---|
| Not signed in | `401`, sign in first | Nothing |
| A field is empty or impossible | `400` with the field name | Nothing |
| The database fails | `500`, try again | Nothing. Everything is undone |
| The reply gets lost after the save | The next try with the same request ID gets `200` and the first medicine | One medicine |

A failed save and a lost reply look the same to the keeper. The request ID tells them apart. If the medicine is there, the server returns it. If not, the server saves it now.

Turning on pings (built):

1. Client: "Turn on pings" asks the browser for the permission, and for an address at its push service. Chrome gets one from Google, for example.
2. API: `POST /api/pings/on` gets this address and two keys of the browser. The server takes only addresses of the known push services, so nobody can use it to reach another computer. The home comes from the sign-in.
3. Storage: one row in `devices`.
4. Response: `201`. The page then asks for everything that is due now, so nobody waits for the next hour. It does the same after each save.

Sending a ping (built):

1. The timer in `pings.js` looks once an hour, from 9 in the morning to 9 in the evening in India. It goes through the homes with pings on, and finds the medicines that are in their last month or past it.
2. Before a ping goes out, the server writes it into `alerts`. The unique rule lets only one run do that, so nobody gets the same ping twice.
3. `push.js` locks the text for each browser of the home, signs the ping, and hands it to the push service (D17).
4. If one browser took it, the alert gets its sent date. If none did, the alert goes away again, and the next run tries once more. The address of a browser that is gone for good is deleted.
5. The browser shows the ping, also when the page is closed. A tap opens that medicine.

Loading the government lists:

1. Client: the first time, the list script downloads the last 60 monthly lists (D12 in the [decision log](DECISIONS.md)). After that it runs once a day at most. It takes the newest 13 again, because old lists can change later ([evidence](TECH_STACK.md#government-list)), and any month the app doesn't have. The newest month can still be empty, so the script skips it.
2. API: `POST /api/lists` gets one month and a secret key. The server checks the key, the field names and the number of entries.
3. Storage: one transaction for each month saves new entries and marks missing ones as removed. If more than half of a list is suddenly gone, everything is undone. From step 5 on, the same transaction also checks every saved medicine, and saves the alerts.
4. Response: the number of new and removed entries. A wrong key gets `401` and a wrong format gets `400`. In both cases the last good list stays.

Failed-batch pings (step 5) go out only after this save. If one can't be sent, the alert stays in the app and the next run tries again.

## One server rule and how I would debug it

The server says "failed" only when the batch number, maker and medicine all match one entry on the list. If nothing is different and a box was only left empty, it asks for that detail. It compares the cleaned batch number, the first main word of the maker, the main words of the medicine and the expiry month. The full table is in [requirements](REQUIREMENTS.md#matching-rules).

- It can miss a listed batch, because the text was cleaned wrongly. I would print both cleaned batch numbers and compare them letter by letter.
- It can name the wrong medicine. I would print all the comparisons for that entry, and add the case to the tests before I change the rule.

## Data model

| Entity | Primary key | Foreign keys | Constraints |
|---|---|---|---|
| homes | id | none | Email is required and unique. Only a hash of the password is stored. The date of consent is required. The wrong passwords of the last 15 minutes are counted |
| sessions | hash of the key | home | One row for each phone or computer that is signed in. The end date is required, 90 days after the last visit |
| people | id | home | A nickname such as "Papa" is required and unique inside a home. No real names |
| medicines | id | home | Name and request ID are required. Home + request ID is unique. Optional: ingredient, maker, batch number and expiry month. A version number goes up with each change. From step 4 on, the status is "kept", "in use" or "finished" |
| use_periods | id | medicine, person | First day is required. Tablets and tablets a day are optional. The last day is "about" or "confirmed" |
| list_months | id | none | The month is required. Month + sample is unique, so the sample list for the demo never mixes with a government list |
| list_entries | id | list month | Every official field as printed. A key made from all fields is unique in its month, so loading a list twice adds nothing. The removed date is optional. The cleaned batch number is not stored, so a better rule also works for old entries |
| matches | id | medicine, list entry | Not built. Step 2 works without it (D16), and step 5 shows if it is needed. Medicine + entry is unique. The result is "failed", "detail missing" or "not sure" |
| alerts | id | medicine | Medicine + kind + month is unique. The kind is "expires" or "expired", and from step 5 on also "failed". The sent date is optional |
| devices | id | home | The push address is required and unique. The two keys that lock a ping are required. The row is deleted when pings are turned off, when the browser signs out, or when the push service says that it is gone |

One home has many people, medicines and devices. One medicine can have many alerts and periods of use. One list month has many entries. One medicine can match several entries, and one entry can match medicines in many homes. If this has to be saved, `matches` links the two.

Changes at the same time:

- Two saves with the same request ID: the unique rule keeps one medicine, and both get it back.
- Two phones correct the same medicine: each change carries the version it started from. The second one gets `409`, and the page shows the newest details.
- Two runs find the same ping: only one of them can write the alert, and only that one sends it.
- A list loads while a medicine is being saved: the hourly job checks every medicine again, so none is missed.

Must be saved as one unit, from step 4 on: a medicine with its period of use. Until then a medicine is one row.

Deletion rule: "Delete my data" removes the home and everything that belongs to it in one transaction. Government entries stay, because they hold nothing about a home.

Privacy rule: a home can read only its own rows, and the home always comes from the sign-in. A ping names the medicine. Only the browser can read it, but it can show on a locked screen, and the app says so before pings are turned on. The photo is deleted after the keeper confirms the details. If an outside service ever reads the photo, the app says so before the first one is sent.

## One example record

| Table | Row |
|---|---|
| homes | 1, demo@example.com |
| people | 3, home 1, "Papa" |
| medicines | 12, home 1, Demo Tablet 40, Sample Pharma, DEMO123, expiry 12/2027, finished |
| use_periods | 20, medicine 12, person 3, 3 October to 1 November 2026, confirmed |
| list_entries | 501, sample list, DEMO123, Sample Pharma |
| matches | 7, medicine 12, entry 501, failed |
| alerts | 9, medicine 12, failed batch, sent |

From these rows I can say who took the failed batch, on which days, and which official record named it.
