# Medicine Ping

Medicine Ping watches the medicines at home. It pings the family before a medicine expires, and when its batch fails a government test, with the dates it was taken.

This is my Winter Camp project. I work on it alone.

![The page "My medicines" with three strips. One batch is on the failed list, one medicine expires this month, and one strip is cut, so its batch number and expiry date are not known. Pings are on.](docs/pictures/medicines.png)

The medicines in the pictures are made up.

## The problem

The person who looks after the medicines at home reads the small date on the strip to know if a medicine can still be used. When they miss the date, or the chemist has cut that part off, they find out too late. Then they throw the medicine away, or use it without knowing. If the batch fails a government test after they bought it, the result goes on a government page, and they would have to search it themselves. I want them to know in time. I will check this with five homes.

What I saw at home:

- On 26 December 2026 an expired medicine was found and thrown away.
- There are usually 2 to 4 common medicines, and sometimes 1 or 2 of them have expired. This is my estimate, not a count.
- The chemist cuts the strip and keeps the part with the expiry date, to show it to the next customers. I think most chemists do this, but I have not checked.

I also asked someone who has a medical store. They keep about 10 medicines at home. They say that the batch number is mostly on the box, and on the bill if you take one. By the [drug rules](https://cdsco.gov.in/opencms/resources/UploadCDSCOWeb/2022/drug_rules/Drugs%20Rules,%201945.pdf) (rule 96), the strip and the box must both show it, with the expiry date. So a full strip has both, and a cut piece can lose them.

They also say that a store does not sell expired medicine 98% of the time, and that the other 1 or 2% may be a mistake. This is their estimate. [Rule 65](https://indiankanoon.org/doc/147665881/) (condition 17) forbids a store to sell a medicine after its date. If they are right, most expired medicines at home were bought before their expiry date, so the home has to watch that date.

One fact I still need to check: how many strips at home still show the batch number and the expiry date. If they are gone, the app needs the box or the bill. Without those it has nothing to watch.

## What is different

Other projects already send both pings, for example [DawaShield](https://github.com/micneeraj/dawashield). The part I add is the dates of use. A test result can come after a strip is finished, and then the family can still show the doctor when it was taken. The reasons are in D01 of the [decision log](docs/DECISIONS.md).

## Project status

This is a prototype. Steps 1 to 3 of the [build order](docs/ROADMAP.md#build-order) work. The app loads the government's failed lists and checks a batch that you type in. It keeps the medicines of a home behind a sign-in, and each one shows its expiry date and its list result. When the last month of a medicine starts, it sends a ping, and one more when the medicine has expired. The ping for a failed batch and the dates of use are not built yet, and the app is not online. The newest notes are in the [progress log](docs/PROGRESS.md).

## Run it

You need a Mac with [Node.js](https://nodejs.org) 24.7 or a newer 24, and PostgreSQL 16 from [Homebrew](https://brew.sh) (`brew install postgresql@16`). In this folder:

```bash
npm install
npm start
```

Open http://localhost:4000. The app has no lists yet, so load them in a second terminal:

```bash
npm run sample
npm run lists
```

`sample` adds one made-up batch for the demo. `lists` downloads the last 60 government lists, and that page opens from India only. Then press "Fill in the sample":

![The app with a sample strip. The boxes hold its name, main ingredient, maker, batch number and expiry date.](docs/pictures/form.png)

"Check this batch" gives this answer:

![The answer "On the failed list" for the sample batch, with the strip and the list side by side.](docs/pictures/answer.png)

"Save to my medicines" asks for an account first. The app sends no emails, so a made-up one such as demo@example.com is fine. Everything you save stays in the database on your computer.

After the first medicine, the app offers pings. Press "Turn on pings", and then "Allow" when your browser asks:

![The box "Get a ping before a medicine expires". A drawn phone shows the ping for Demo Syrup: "Expires on 31 January 2027. If you still need it, please ask your chemist for a new one."](docs/pictures/ping.png)

To see a ping at once, press "Send a test ping", or save a medicine that expires this month. The other pings come in the morning of their day, while the app runs. I tested this in Chrome on my Mac. If nothing shows, allow notifications for your browser in the system settings, and turn off Do Not Disturb.

`npm test` runs the tests on their own database. `npm run measure` shows how good the matching rules are on all loaded lists.

## The government lists

The failed lists come from CDSCO (Central Drugs Standard Control Organization), the government office for medicines. This project has no connection to it.

- The lists are not in this repository. `npm run lists` downloads them from [the official page](https://cdscoonline.gov.in/CDSCO/viewPublicNSQDrug) to your own computer.
- CDSCO [asks for permission](https://cdsco.gov.in/opencms/opencms/en/Copyright-Policy/) before its content is copied. I have to ask before the app goes online. Until then this repository shows it with pictures.
- The app only shows what a list says. If a batch is not on the lists, this does not mean the medicine was tested or is good. Please ask a doctor or chemist.

## Put it online

This waits for the permission above, and for what the [roadmap](docs/ROADMAP.md#before-it-goes-online) lists. The settings for [Vercel](https://vercel.com) are in `vercel.json`. The Vercel project needs a Neon database, which brings its own address, and the `LIST_KEY` and the `PUSH_KEY` from `.env`. The government page opens from India only, so the lists come from my computer. Write the address of the online app into `.env` as `ONLINE_URL`, then run:

```bash
npm run sample online
npm run lists online
```

## Where to read

1. [Requirements](docs/REQUIREMENTS.md): what the app must do, and the exact words it may use.
2. [Roadmap](docs/ROADMAP.md): what comes first, the one-minute demo, and what I left out.
3. [Architecture](docs/ARCHITECTURE.md): how one request works, and what is stored.
4. [Technology choices](docs/TECH_STACK.md): the tools, the tests behind them, and the government list.
5. [Engineering practices](docs/BEST_PRACTICES.md): how I write and check code.
6. [Decisions](docs/DECISIONS.md): why each big choice was made.

For AI assistants: [project context](AI_CONTEXT.md) and [working rules](AGENTS.md).
