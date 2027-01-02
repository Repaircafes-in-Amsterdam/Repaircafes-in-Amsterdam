# Health check

A monthly check whether the Repair Cafés on [repaircafe.amsterdam](https://repaircafe.amsterdam) are still right: do the links work, do the dates and times match other sources, and are the Repair Cafés still active? The script does what can be automated, the rest is reading and judging, by a person or an AI agent.

**A finding is a question, not a correction.** Websites and repaircafe.org are often out of date too. Don't change our data because of a finding, ask the Repair Café first.

## 1. Run the script

```bash
npm run health-check
```

It gets the published Repair Cafés and festivals from the public API of the website, so it doesn't need a key or database. It only reads, takes less than a minute, and writes `health-check/report.md` (gitignored). `health-check/findings.json` remembers when something was first found, so the report can mark what's new. Remove that file to start over. When our own data can't be read it stops with an error, and keeps the last report.

| Automated | |
| --- | --- |
| Links | Errors, pages that are gone, links that end up on another site (also for visitors from Google), and obvious spam |
| repaircafe.org | Other times, days, address or email. Pages that disappeared or moved. Repair Cafés that only they list. Pages nobody touched for years |
| Websites | Times near a mention of repairing, and lines about closures to read |
| Our agenda | Shown as open while the closed text mentions a holiday, no upcoming dates, a long closure that's about to end, dates in an upcoming school holiday |
| Our data | No email address, not verified, passed dates and holiday data that runs out. The CMS itself already refuses things like an end time before the start time |

Check a single link with `npm run health-check -- --link <url>`.

## 2. Check what the script can't

1. **Spam.** The script only recognizes other domains and a few words. Look at every link it marks as a problem, and open the websites in a browser when something seems off. Don't click around on a suspicious site.
2. **Social media** (needs a login). Read the recent posts: closures, a move, other times, stopping. Note the date of the last post. "Content isn't available" while logged in means the page is gone. Only read: don't like, follow, post or send messages.
3. **Sites that block scripts.** Open them in a browser.
4. **Lines about closures.** Is it about the Repair Café, the building or something else? And about this year?
5. **The building.** For dates in an upcoming holiday, also look at the website and social media of the community center. The Repair Café can be closed while the building is open, and the other way around.
6. **Our mailbox.** Did they already answer? Look for replies to the last mailing, bounced messages, and earlier questions that are still open. A reply from the Repair Café beats every website.
7. **Signs of life.** The last post, the last reply, and the last activity on repaircafe.org together say who to call first. No news doesn't prove that a Repair Café has stopped.
8. **Festivals.** Do the dates and links of upcoming ones still work?

In the check before the summer and Christmas holidays, step 5 is the most important: most mistakes are about those weeks.

## 3. Report

Start with what's new or urgent, meaning wrong within the next two weeks. Per Repair Café:

- what's wrong, what we have and what the other source says, with the date of the source;
- how sure it is: confirmed by the Repair Café, stated on a page, or only a suspicion;
- **all links, written out**: our page (`https://repaircafe.amsterdam/cafe/<slug>`), the page where the difference was found, and their other links from the report. For social media the link to the post itself;
- what to do: change our data (with the exact old and new value), ask the Repair Café, or nothing.

List what couldn't be checked separately, with links. Don't hide it, and don't count it as fine. Keep known findings that didn't change short.

## 4. Draft emails with questions

When a Repair Café has to clear something up, prepare an email for a person to send.

**Before writing**

- Check in the mailbox that they didn't already answer, and what was asked before. Use the address they last replied from, or the public email address in the CMS.
- One email per contact, also when that person runs several Repair Cafés. Combine all questions.
- Use a name only when it's known to be the current contact, "Contactpersonen" in the CMS can say so. An AI assistant can't see that field. Otherwise start with "Hallo,".
- Check each claim against the source again right before writing.

**The text**, in Dutch, friendly and short:

1. The question or the news first.
2. What's on repaircafe.amsterdam now, and what the other source says, with its date and a link. Say it neutrally: we may be the one that's wrong.
3. Concrete questions that can be answered in one line, with dates and weekdays: "Zijn jullie op woensdag 30 december open?" Number them if there's more than one.
4. What happens with the answer, and what was already changed.

- Is a website hijacked? Don't make the link clickable, and suggest to check the domain name and hosting and to change the passwords.
- Leave out private details of others, and don't mention that this was an automated check of their social media.
- Close with "Met vriendelijke groet," and the name of the sender.

**Example**, save it as `mails/drafts/<date>-<slug>.txt` (gitignored):

```
---
to: repaircafe@example.org
subject: Wanneer is het Repair Café weer open?
---
Hallo,

Op jullie website zag ik dat het Repair Café tijdelijk gesloten is en in 2027 weer terugkomt. Ik heb het daarom op repaircafe.amsterdam tot en met 31 december op gesloten gezet.

Ik heb nog twee vragen, zodat bezoekers niet voor een dichte deur komen:

1. Op welke datum gaan jullie weer open? Nu staat zaterdag 2 januari als eerste keer op repaircafe.amsterdam.

2. Welke openingstijden kloppen?
- Op jullie homepage en repaircafe.amsterdam: dinsdag 10:30 - 12:00.
- Op repaircafe.org: dinsdag 11:00 - 16:00.

Als jullie me de juiste datum en tijden doorgeven, pas ik ze aan op repaircafe.amsterdam.

Alvast bedankt!

Met vriendelijke groet,
Peter Uithoven
Repair Cafés in Amsterdam
```

**Open it in Thunderbird**

```bash
npm run draft-email -- mails/drafts/<file>.txt          # preview
npm run draft-email -- mails/drafts/<file>.txt --open   # open the window
```

The email comes from info@repaircafe.amsterdam and is never sent by the script. Look at the window before sending: the address, line breaks and links.

## 5. Process the answers

Change it in the CMS, in one of two ways:

- A person changes it in [the admin](https://repaircafe.amsterdam/admin) and publishes it.
- An AI assistant saves it as a draft, see [docs/cms-assistant.md](../../docs/cms-assistant.md). It shows the old and new values first. A person checks the draft and publishes it.

The website shows it after publishing. Run the health check again to see whether the finding is gone.

The closed text, like "Kerst", is only for visitors and doesn't close anything by itself. The agenda uses the holidays that are selected under "Gesloten tijdens", and the dates under "Andere gesloten periodes". Official holidays and 31 December are always closed. For a day that it's open anyway, add it to "Extra data".
