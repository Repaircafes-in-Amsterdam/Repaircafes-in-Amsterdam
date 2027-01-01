# Repair Cafés in Amsterdam

A volunteer-run initiative by and for Repair Cafés in Amsterdam. Our goal is to make Repair Cafés easier to find by listing them with clear opening hours. The agenda is currently Amsterdam specific but we'd like to enable other cities or regions to use it as well. For general info on Repair Cafés see https://repaircafe.org. The agenda is open source and community-driven.

Want to add a Repair Café or report incorrect/incomplete info? Please get in touch. For adding new cafés we prefer this questionnaire (Dutch): https://forms.gle/AQJHMQ7xQsFJ77b47.

This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Demo of the CMS

To try or work on the CMS, without any settings or real data (requires [Docker](https://docs.docker.com/get-started/get-docker/)):

```bash
npm install
npm run demo
```

This starts a database, fills it with made-up Repair Cafés and festivals and the pages of `cms/pageContents`, and starts the website like `npm run dev` does. It shows the addresses when it's ready. The first one is [http://localhost:3200](http://localhost:3200), or the next free port. Everyone has the password `demodemo`:

| Account                  | Role                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `admin@example.test`     | Admin                                                                                                   |
| `manager@example.test`   | Community manager                                                                                       |
| `organiser@example.test` | Organiser of four Repair Cafés and two festivals: published, draft and with unpublished changes         |
| `fellow@example.test`    | Organiser, shares the Repair Café Bibliotheek Fictie with the one above                                 |
| `other@example.test`     | Organiser of only Buurthuis De Schets                                                                   |
| `feedback@example.test`  | Organiser of only Buurtcentrum Voorbeeld, which was sent back with feedback                             |
| `new@example.test`       | Organiser who doesn't organise anything yet                                                             |
| `invited@example.test`   | Invited as an organiser. Has no password yet, the terminal shows the link to choose one. It works once. |
| `assistant@example.test` | [Assistant](docs/cms-assistant.md), only for the API, with the key `demo-assistant-key`                 |

Logins on `localhost` are shared between all ports, so a new login replaces the previous one. That's why the terminal shows a separate address for every account, like `http://admin-3200.localhost:3200/admin`. If your browser doesn't open those, use a private window per account.

- Your changes are kept. `npm run demo -- --reset` starts over with new data. Do that too after switching to a branch with other fields, or when the festivals are in the past.
- Emails are never sent, they're shown in the terminal.
- `.env.local` isn't needed. The demo doesn't use its database, email or analytics settings, so it can't touch real data.
- Only your own computer can open it. To try it on your phone, use `npm run demo -- --host`: the terminal then also shows an address for others on the same network. If it doesn't load, a firewall may be blocking it.
- If it stops with "Too many open files" on Linux, other programs use up the file watchers. Raise the limit with `sudo sysctl fs.inotify.max_user_instances=1024`.

To review a branch without disturbing your own work, use a [worktree](https://git-scm.com/docs/git-worktree). Each one has its own demo database and port, so several can run at the same time:

```bash
git fetch
git worktree add ../review-something origin/some-branch
cd ../review-something
npm install
npm run demo
```

Remove it with `git worktree remove ../review-something`, the next `npm run demo` anywhere removes its database. They all share one database server, so `npm run db:stop` stops it for all of them.

To change the example data see `cms/demo` and `scripts/demo/accounts.mjs`. The Repair Cafés and festivals themselves come from `cms/sample-data`.

### Screenshots of the CMS

Organisers keep their own Repair Cafés and festivals up to date. Their start page shows the status, the next opening and any feedback:

![The start page of an organiser with several Repair Cafés and festivals](docs/cms-screenshots/03-dashboard.png)

With a single Repair Café, that was sent back with feedback:

![The start page of an organiser with one Repair Café and feedback from a community manager](docs/cms-screenshots/03-dashboard-commentaar.png)

Community managers see what's waiting for approval, and which Repair Cafés and festivals don't have an organiser yet:

![The start page of a community manager](docs/cms-screenshots/20-communitymanager-dashboard.png)

<details>
<summary>More screenshots, as an organiser</summary>

#### Logging in

![The login page](docs/cms-screenshots/02-inloggen.png)

#### The start page of an organiser without any Repair Cafés or festivals

![A welcome with buttons to add a Repair Café or festival](docs/cms-screenshots/03-dashboard-leeg.png)

#### The menu

![The menu, with the Repair Cafés and festivals](docs/cms-screenshots/03b-menu.png)

#### The lists of Repair Cafés and festivals

![The list of Repair Cafés](docs/cms-screenshots/04-repair-cafes-overzicht.png)

![The list of festivals](docs/cms-screenshots/12-festivals-overzicht.png)

#### Editing a Repair Café

![The details of a Repair Café](docs/cms-screenshots/05-repair-cafe-gegevens.png)

![Its location](docs/cms-screenshots/06-repair-cafe-locatie.png)

![Its opening times](docs/cms-screenshots/07-repair-cafe-openingstijden.png)

![Its opening times, with everything unfolded](docs/cms-screenshots/08-repair-cafe-openingstijden-open.png)

![Its donations, with a payment link and the permanent donation link and QR code](docs/cms-screenshots/09-repair-cafe-donaties.png)

#### Editing a festival

![The form of a festival that waits for approval](docs/cms-screenshots/13-festival-bewerken.png)

#### Account

![The account of an organiser](docs/cms-screenshots/14-account.png)

#### On a phone

<img src="docs/cms-screenshots/15-mobiel-overzicht.png" alt="The list of Repair Cafés on a phone" width="300">
<img src="docs/cms-screenshots/16-mobiel-repair-cafe.png" alt="Editing a Repair Café on a phone" width="300">

</details>

They're in `docs/cms-screenshots`, in Dutch and with the made-up data of the demo. After changing how the CMS looks, make them again (requires Docker, and once `npx playwright install chromium`):

```bash
npm run cms-screenshots
```

Add `-- --only dashboard` for only the ones with that in their name. It uses its own database and removes it afterwards, so your demo stays as it is. To add one, see `scripts/cms-screenshots.mjs`.

### CMS (optional)

We're moving the data from the spreadsheet to a CMS, [Payload](https://payloadcms.com/), step by step (see [#96](https://github.com/Repaircafes-in-Amsterdam/Repaircafes-in-Amsterdam/issues/96)). The website gets its Repair Cafés, festivals and pages with only content (like [/about](https://repaircafe.amsterdam/about)) from it. Without a database the website works too, with the made-up Repair Cafés and festivals of `cms/sample-data` and the pages of `cms/pageContents`. That's also what the browser tests and preview deployments use, so you only need this to work on the CMS itself. It requires [Docker](https://docs.docker.com/get-started/get-docker/) for the database.

1. Copy `DATABASE_URL` and `PAYLOAD_SECRET` from `.env.local.example` to `.env.local` and fill in the secret.
2. Start the database with `npm run db:start` (and stop it with `npm run db:stop`, that keeps the data).
3. Run `npm run dev`, open [http://localhost:3000/admin](http://localhost:3000/admin) and create the first user, who becomes an admin.
4. Optionally fill it with the festivals of `data/data/festivals.json`, with `npm run import-festivals`, and with the pages of `cms/pageContents`, with `npm run import-pages`. They skip what already exists.

For moving to the CMS there's also `npm run import-cafes`, which imports the Repair Cafés from the spreadsheet. That includes private contact details, so only use it for the real database or on your own computer, and never share that database.

To back up the local database run `npm run db:backup`, which saves it in `backups/`. `npm run db:restore` lists the backups, and `npm run db:restore -- backups/<file>` puts one back, after backing up the current data. Add `--database repaircafes_old` to restore it next to the current data instead. Backups include private details, so don't share them.

The website remembers what it gets from the database, and forgets it when something is published, unpublished or deleted in the admin. So visitors don't have to wait for the database, which goes to sleep at Neon when it isn't used. That also counts for what visitors get from the API. Changes from outside the website, like an import while it's running, only show up after publishing something or a new deployment. `npm run dev` always shows the current data.

When editing a Repair Café, a button looks up the postcode, district and coordinates of its address with [PDOK](https://www.pdok.nl/), the address service of the Dutch government. Another one fills in the empty fields with what [repaircafe.org](https://www.repaircafe.org/) knows. Festivals have the first button too, for the postcode and district. Everything can be corrected by hand. See `cms/lookup`.

Drafts of Repair Cafés, festivals and pages can be previewed on the website: next to the form with the eye button (not on phones), or in a new tab with the button beside it. Both show the last saved draft, in the language that's being edited, and the one next to the form refreshes after saving. Only the Repair Café, festival or page that's open shows its draft, also on the map and in the agenda, everything else is what visitors see. A bar at the top of the website says so and has a button to stop. It uses the [Draft Mode](https://nextjs.org/docs/app/guides/draft-mode) of Next.js, but that alone doesn't show any drafts: they're only for users who can read them in the CMS. Previews don't count as visits in PostHog. See `app/data/preview.ts` and `cms/preview.ts`.

Texts that differ per language can only be published or submitted for approval in both languages, or empty in both. Below a text without a translation there's a link to the same field in the other language, which saves a draft first. The sidebar has a link to the whole document in the other language. See `cms/fields/translations.ts`.

The pages under "Pagina's" are made of blocks: texts, videos, frequently asked questions and contact details. Both languages have the same blocks, only the texts in them are translated, so moving a block moves it in both. A link in a text to something on our own website is best chosen from the list, then it follows the language of the visitor and a new slug. A new page doesn't get into the menu by itself, that's still in the code. Organisers can't edit pages, and only admins can delete a page or change its slug, and a page can't get a slug the website already uses (see `RESERVED_SLUGS` in `cms/pagePaths.ts`, which a test compares with the folders in `app/[locale]`). To add a kind of block: define it in `cms/blocks`, give it an icon in `cms/theme.ts`, show it in `app/components/PageContent.tsx` and add a migration. The pages in `cms/pageContents` are how they were when they moved to the CMS, changing those doesn't change the website.

The live website runs on Vercel, with a database at [Neon](https://neon.com/) (free plan, Frankfurt). Set these environment variables in Vercel, for Production only:

- `DATABASE_URL`: Neon's connection string with "Connection pooling" on. Without it a production build fails.
- `DATABASE_URL_UNPOOLED`: the same with "Connection pooling" off, for the migrations.
- `PAYLOAD_SECRET`: a different one than on your own computer.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and `MAIL_FROM`: for invitations, approvals and password reset emails, the same as for the mailing (see `.env.local.example`). On your own computer those emails are only shown in the terminal.

Previews shouldn't have the ones of the live database, so they never show or change the real data. To try something with a database on a preview, use the separate Neon project `repaircafes-test`, which only has made-up data, and set the variables for just that Git branch.

Before building, Vercel runs the migrations in `cms/migrations` when there's a database (`build:vercel`). After changing collections or fields, add a migration with `npm run payload -- migrate:create <name>`. Only a database on your own computer follows the configuration automatically.

To run something on the live database from your own computer, set `LIVE_DATABASE_URL` in `.env.local` to Neon's connection string with "Connection pooling" off:

- `npm run db:backup-live` downloads a backup to `backups/`. The local database has to be running, and `npm run db:restore -- backups/<file> --database repaircafes_live` checks it by restoring it there. It has private details, so keep it safe.
- `npm run live -- <command>` runs the migrations or an import, or creates an admin. See `scripts/live.mjs`.

The configuration is in `payload.config.ts` and `cms/`. While developing, the tables of your local database follow it automatically. After changing collections or fields run `npm run generate:types`, and after adding components to the admin `npm run generate:importmap`.

Admins and community managers add other users with "Uitnodigen" above the list of users, community managers only organisers. They get an email with a link to choose a password, which is valid for 7 days. The list shows who hasn't done that yet. See `cms/invite.ts`. On your own computer the email, with the link, is shown in the terminal.

The role "Organisator" is for the organisers of Repair Cafés and festivals (see [#97](https://github.com/Repaircafes-in-Amsterdam/Repaircafes-in-Amsterdam/issues/97)). What they organise is stored on their account. They see and edit their own Repair Cafés and festivals, and can add new ones, which links them to it. They never see the internal fields. The page of a Repair Café or festival shows who organises it, with a button to invite someone, which organisers can use too. Inviting an organiser who already has an account adds it to that account. The start page shows organisers their own Repair Cafés and festivals, and community managers what's waiting for approval and what doesn't have an organiser yet, see `cms/startPage.ts`. Visitors and the public API never get the organisers. See `cms/access.ts` and `cms/fields/organisers.ts`.

Organisers only save drafts, what's on the website stays the same until a community manager or admin approves it:

- An organiser submits the draft with "Indienen ter goedkeuring", which takes the place of the publish button. All community managers get an email, or the admins when there are no community managers.
- The lists of Repair Cafés and festivals have a link "Wacht op goedkeuring" that shows only what's waiting.
- At the top of the page, "Bekijk wat er veranderd is" compares it with what's on the website.
- Publishing approves it. "Commentaar sturen" sends it back with feedback, which the organisers see at the top of the page until they submit it again. They get an email about both, and replying to it goes to the manager who did it.
- "Terugdraaien naar gepubliceerde versie" drops the changes in both languages, without an email.

See `cms/hooks/approval.ts` for the steps, `cms/hooks/draftsOnly.ts` for what's refused and `cms/approvalEmails.ts` for the emails. They're in both Dutch and English, since the language someone chose in the admin is only in a cookie of their browser. On your own computer the emails are shown in the terminal. All messages and emails are written out in [Approval, step by step](docs/approval-scenario.md).

Every Repair Café can have a permanent donation URL, like `/d/jeltje`, that forwards to its current payment link (see [#102](https://github.com/Repaircafes-in-Amsterdam/Repaircafes-in-Amsterdam/issues/102)). Organisers fill in the payment link on the "Donaties" tab, and download a QR code there to print once. It's saved immediately and apart from the Repair Café, in the collection `donations`. A community manager approves the first link, later changes work immediately. The community managers and the other organisers get an email about those. See `cms/collections/Donations.ts` and `app/[locale]/d`.

The role "Assistent" is for AI. It uses an API key, can only save drafts and doesn't see contact persons. See [An assistant for the CMS](docs/cms-assistant.md).

Mistakes in Payload's own Dutch translations are corrected in `cms/translations.ts`.

The admin has the look of the website thanks to [payload-theme](https://github.com/liderbektas/payload-theme), see `cms/theme.ts`. That's also where a new collection gets its icon.

## Contributing

We welcome contributions of all kinds. A few valuable ways to help:

- Community management: help communicate with Repair Cafés to keep the agenda accurate and complete.
- Visual/UI/UX design: improve structure, navigation, and user experience.
- Development: mainly front‑end (React, Next.js, Tailwind). Check the codebase and pick an issue to work on.

New to the project? Start by browsing open issues:

- Open issues: https://github.com/Repaircafes-in-Amsterdam/Repaircafes-in-Amsterdam/issues
- Good first issues (if available): filter by the label on the issues page

Suggested workflow:

1. Comment on an issue to express interest or ask clarifying questions or open a new one for other improvements.
2. Fork it.
3. and create a feature branch.
4. Run the app locally (see Getting Started).
5. Make changes.
6. And open a PR.

## Data

### Repair Café data

We have a Google Spreadsheet that stores the Repair Cafés data. In the future we hope to move this into a database and make it editable by the Repair Café organizers using their own logins.
[Example spreadsheet](https://docs.google.com/spreadsheets/d/1Jm1jFasNHkmciVD3OYLXgb0SqZuI_2GF7tIlcbyOQKw/edit?gid=0#gid=0).
It contains the columns mentioned in the `SheetCafe` type (see [the import](cms/import/types.ts)) + the ones that are put nested under links see LINK_COLUMNS in [update-data](https://github.com/Repaircafes-in-Amsterdam/Repaircafes-in-Amsterdam/blob/main/data/update-data.mjs). The `slug` is automatically generated. The `MultilingualData` columns are prefixed by locales like `en:` and `nl:`.
A Repair Café with multiple opening times has one line per opening time in `rrule`, `startTime` and `endTime`, in the same order.
The description of the days, like "Elke 1e en 3e dinsdag van de maand", is generated from the `rrule` in every language (see [describeRRules](app/utils/describeRRules.ts)). Rules with the same time are combined. `update-cafes` warns about rules we can't describe yet: the website only shows the times for those, until [parseRRule](app/utils/parseRRule.ts) supports them.
We export it's data, combine it with the sources below and save it into a json file by running:

```bash
npm run update-data
```

For this to work you'll need to create a service account, duplicate `.env.local.example` to `.env.local` fill in `GOOGLE_PRIVATE_KEY` `GOOGLE_PRIVATE_KEY` and give the the service account access to your spreadsheet.  
More info: https://theoephraim.github.io/node-google-spreadsheet/#/guides/authentication

### Health check

Every month we check whether the data still matches the websites of the Repair Cafés and repaircafe.org. See [scripts/health-check](scripts/health-check/README.md).

```bash
npm run health-check
```

### Festivals data

Similar to Repair Cafés data we have a sheet in our Google Spreadsheet with Festivals data. These are events that happen only once.
[Example spreadsheet](https://docs.google.com/spreadsheets/d/1Jm1jFasNHkmciVD3OYLXgb0SqZuI_2GF7tIlcbyOQKw/edit?gid=22042023#gid=22042023).
It contains the columns mentioned in the `SheetFestival` type (see [the import](cms/import/types.ts)).
We export its data and save it into a json file, which `npm run import-festivals` puts in the CMS, by running:

```bash
npm run update-festivals
```

### Holidays data

We use openholidaysapi.org to retrieve accurate dates on public and school holidays. We download it to a json to prevent being directly dependant on it for the function of the website. It enables downloading 3 years into the future, so ones in a while we need to run the update data script. To update the data run:

```bash
npm run update-holidays-data
```

### Ramadan data

We use api.aladhan.com to retrieve Ramadan dates. We download it to a json to prevent being directly dependant on it for the function of the website. It enables downloading 5 years into the future, so ones in a while we need to run the update data script. To update the data run:

```bash
npm run update-ramadan-data
```

### Repaircafe.org map data

We use the [repair.org API](https://www.repaircafe.org/api/) to pull in the coordinates they know. We download it to a json to prevent being directly dependant on it for the function of the website. To update that data run:

```bash
npm run update-map-data
```

### Manual map data

For the Repair Cafés that are not on [repair.org](https://www.repaircafe.org/) or for when we want to override their coordinates we can store the coordinates in `manual-map-data.json`. When the `update-data` is run it first checks `manual-map-data.json`, if none are found it checks the Repair Cafés map data and when it still can't find coordinates it will add an entry to `manual-map-data.json` so it can be filed in.  
A site like https://www.latlong.net/ can be used to find coordinates.

## Cheatsheet

The `/cheatsheet` page offers a PDF per language (`public/cheatsheet/*.pdf`) with preview images of both pages. When a PDF changes, regenerate its previews (requires `pdftoppm` from poppler-utils):

```bash
cd public/cheatsheet
pdftoppm -png -scale-to-x 640 -scale-to-y -1 repair-cheatsheet-en.pdf preview-en
pdftoppm -png -scale-to-x 640 -scale-to-y -1 reparatie-cheatsheet-nl.pdf preview-nl
# Shrink to 256-color PNGs (practically lossless for these sheets, ~half the size)
node -e 'const sharp = require("sharp"), fs = require("fs");
  for (const f of fs.readdirSync(".").filter((f) => /^preview-.*\.png$/.test(f)))
    sharp(fs.readFileSync(f)).png({ palette: true, colours: 256, compressionLevel: 9 }).toFile(f);'
```

The previews are stored as PNG because JPG blurs the text and lines. Next.js serves page 1 as AVIF/WebP; page 2 is served as-is (`unoptimized`) because, being line art, its PNG is smaller than the AVIF/WebP versions.

## API

The Repair Café data is also available as a read-only API, if you'd like to build something with it yourself:

- `GET /api/cafes` — the Repair Café data as JSON, from the [REST API of Payload](https://payloadcms.com/docs/rest-api/overview). It's in pages of 10 by default, use for example `/api/cafes?limit=100&locale=en` to get everything in English.
- `GET /api/cafes.csv` — the same data as CSV, for use in spreadsheets. Has a column per language for the translated texts, or only one language with the optional `lang` query parameter (e.g. `/api/cafes.csv?lang=en`).

## Other scripts

- `dev` Start in development mode.
- `demo` Start in development mode with made-up data and accounts, see [Demo of the CMS](#demo-of-the-cms).
- `cms-screenshots` Make the screenshots of the CMS for this README again, see [Screenshots of the CMS](#screenshots-of-the-cms).
- `build` Build for production usage.
- `build:analyze` Build for production usage and analyze the bundle.
- `start` Start a Next.js production server, using build code.
- `test` Execute unit tests.
- `test:watch` Watching test files to automatically run unit tests.
- `test:cms` Test what visitors can get from the CMS, like that private fields stay private. Needs the database (`npm run db:start`), it uses a separate `repaircafes_test` in there.
- `test:e2e` Build the site and run the browser tests in `e2e/` against it with [Playwright](https://playwright.dev/) (pages, filters, menu, map, scroll position). Run `npx playwright install chromium` once first. Set `E2E_DEV=1` to test against the dev server instead.
- `test:e2e:ui` Open Playwright's UI to run and debug browser tests against the dev server.
- `test:visual:baseline` Take reference screenshots of all pages and some states (menu, selects, hovered marker), on desktop and mobile.
- `test:visual` Compare the site with the reference screenshots.
- `test:visual:report` Show the differences side by side after `test:visual` failed.
- `perf` Build the site and measure the performance of the main pages with Lighthouse, compared with the baseline.
- `perf:baseline` Same, but save the results as the new baseline.
- `perf:live` Measure the deployed site (https://repaircafe.amsterdam).
- `usage` Show how much we use of the free plans of Vercel and Neon, see [Usage of the free plans](#usage-of-the-free-plans).
- `verify` Run all checks: lint, types, formatting, unit tests and browser tests (not the visual tests).

### Browser tests

The browser tests build the site into `.next-e2e` (so a running `npm run dev` isn't disturbed) and pretend it's the date in `e2e/constants.ts` (via `E2E_NOW`), so the agenda is the same on every run. PostHog is turned off in that build (an empty `NEXT_PUBLIC_POSTHOG_KEY`), so test runs don't end up in the analytics. They never use a database, so the Repair Cafés and festivals are the made-up ones of `cms/sample-data`. A dev server that was already running (with `E2E_DEV=1`) is reused as it is, so it does send analytics if `.env.local` has a key, and use the database if that has one.

The visual tests are for checking that a change (like a dependency update) doesn't change how the site looks. The reference screenshots aren't committed. Instead:

1. Before the change (for example on `main`): `npm run test:visual:baseline`.
2. After the change: `npm run test:visual`. When screenshots differ, `npm run test:visual:report` shows them side by side, with the differences in red.
3. When the differences are intended, run `npm run test:visual:baseline` again.

The map itself (its tiles) is hidden in the screenshots, the markers and names are not.

### Performance

`npm run perf` measures the main pages with [Lighthouse](https://developer.chrome.com/docs/lighthouse), the engine behind [PageSpeed Insights](https://pagespeed.web.dev/) and the Lighthouse panel in Chrome's DevTools. Each page is measured 3 times and the median is shown (score, FCP, LCP, TBT, CLS, Speed Index and page weight), since the numbers vary from run to run. Like the browser tests it uses a production build (in `.next-lighthouse`, so a running `npm run dev` isn't disturbed), the date of `e2e/constants.ts` and Playwright's Chromium (set `CHROME_PATH` to use another one).

1. Before the change (for example on `main`): `npm run perf:baseline`.
2. After the change: `npm run perf`. Differences with the baseline are shown in green (better) and red (worse); small differences are hidden as noise.

Options (after `--`, for example `npm run perf -- --desktop --pages /,/events`): `--desktop` (default is mobile, like PageSpeed Insights), `--runs <n>`, `--pages <paths>`, `--skip-build` and `--url <site>`. The HTML reports of the median runs, with the details and suggestions, are saved in `lighthouse/`.

The numbers of a local build are better than those of PageSpeed Insights, since there's no real network and the computer is faster, so compare them with each other, not with PageSpeed Insights. `npm run perf:live` measures the deployed site, on this computer.

Measurements don't end up in the analytics either: PostHog is turned off in the local build, and requests to `*.posthog.com` are blocked, also with `perf:live`. So PostHog's scripts aren't part of the numbers.

### Usage of the free plans

`npm run usage` shows how much of the limits of Vercel and Neon is used, and how much a month would use at the current pace. We check this every week. It only reads. Once, before using it:

1. Log in to Vercel with `npx vercel@69 login`, with an account that's in our team.
2. In Neon, open the organization and go to Settings > API keys. Create a project-scoped key for `repaircafes-production`, and optionally one for `repaircafes-test`.
3. Put the keys and the ids of the projects in `.env.local`, see `.env.local.example`. The keys can also change the database, so keep them safe and never set them in Vercel.

When a limit is reached, Neon suspends the database until the next month and Vercel can pause the website.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
