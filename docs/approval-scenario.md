# Approval, step by step

What an organiser and a community manager see from the invitation until something new, and later a change, is approved: the message at the top of the edit page, and the emails. Use it to try it out, or to check the texts.

Olli is an organiser and Mo is a community manager. Both are made up.

The texts are in `cms/components/ApprovalNotice.tsx` (messages), `cms/invite.ts` (the invitation) and `cms/approvalEmails.ts` (the other emails). Update this page when you change them.

## Trying it yourself

- Use a local database, never the live one. You need an account with the role "Communitymanager" for Mo, who invites Olli in step 1.
- To be logged in as both at once, open the admin at a different address for each, like `http://olli.localhost:3000/admin` and `http://mo.localhost:3000/admin`. Browsers keep logins per address.
- The language is a setting on the account page, and is also kept per address. So with four addresses you can see everyone in both languages.
- Emails aren't sent on your own computer but shown in the terminal. They're always in both languages.
- Reload the page of the other person after every step.

## Inviting an organiser

### 1. Mo invites Olli

Mo goes to "Gebruikers" / "Users", clicks "Uitnodigen" / "Invite", fills in Olli's name and email address, and clicks "Uitnodiging versturen" / "Send invitation".

Email to Olli:

> **Uitnodiging / Invitation: Repair Cafés in Amsterdam**
>
> Hallo Olli Organisator,
>
> Mo Manager heeft je uitgenodigd als organisator van de website Repair Cafés in Amsterdam. Kies via deze link een wachtwoord, daarna ben je meteen ingelogd:
>
> _link to choose a password_
>
> De link is 7 dagen geldig. Vraag daarna om een nieuwe uitnodiging.
>
> Mede-organisatoren en de beheerders van de website kunnen je naam, e-mailadres en telefoonnummer zien. Bezoekers niet.
>
> Daarna log je in op: _link to the admin_
>
> ---
>
> Hi Olli Organisator,
>
> Mo Manager invited you as organiser of the website Repair Cafés in Amsterdam. Choose a password with this link, after that you're logged in:
>
> _link to choose a password_
>
> The link is valid for 7 days. After that, ask for a new invitation.
>
> Fellow organisers and the managers of the website can see your name, email address and phone number. Visitors can't.
>
> Later on you log in at: _link to the admin_

When Mo also chooses Repair Cafés or festivals, the email names those instead of the website: "als organisator van Repair Café Jeltje. Op de website Repair Cafés in Amsterdam houd je de gegevens daarvan bij." / "as organiser of Repair Café Jeltje. On the website Repair Cafés in Amsterdam you keep its information up to date."

### 2. Olli chooses a password

Olli opens the link, chooses a password and is logged in. Mo now sees Olli as active in the list of users. Nobody gets an email.

## A new Repair Café

### 3. Olli adds a Repair Café

Olli fills in the name "Repareerhoek" and clicks "Bewaar concept" / "Save Draft". Nobody gets an email.

|      | Nederlands                                                                                         | English                                                                          |
| ---- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Olli | Wat je hebt opgeslagen staat nog niet op de website. Dien het in ter goedkeuring als het klaar is. | What you saved isn't on the website yet. Submit it for approval when it's ready. |
| Mo   | Dit staat nu niet op de website. Publiceren maakt het zichtbaar voor bezoekers.                    | This isn't on the website now. Publishing makes it visible to visitors.          |

### 4. Olli submits it

Olli clicks "Indienen ter goedkeuring" / "Submit for approval". When something required is missing, like the address or the opening times, it says what and doesn't submit it.

|      | Nederlands                                                                                                                                                           | English                                                                                                                                                     |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Olli | Dit wacht op goedkeuring door een communitymanager. Je krijgt daar een e-mail over. Wat je intussen nog opslaat, wordt ook meegenomen.                               | This is waiting for approval by a community manager. You'll get an email about it. What you still save in the meantime is included.                         |
| Mo   | Een organisator heeft dit ingediend ter goedkeuring. Publiceren keurt het goed en maakt het zichtbaar voor bezoekers. Moet er nog iets anders? Stuur dan commentaar. | An organiser submitted this for approval. Publishing approves it and makes it visible to visitors. Does something still need to change? Then send feedback. |

Email to Mo:

> **Ter goedkeuring / For approval: Repair Café Repareerhoek**
>
> Hallo Mo Manager,
>
> Olli Organisator heeft Repair Café Repareerhoek ingediend ter goedkeuring. Bekijk het, en publiceer het of stuur commentaar:
>
> _link to the edit page_
>
> Heb je een vraag? Beantwoord dan deze e-mail, je antwoord gaat naar Olli Organisator.
>
> ---
>
> Hi Mo Manager,
>
> Olli Organisator submitted Repair Café Repareerhoek for approval. Check it, and publish it or send feedback:
>
> _link to the edit page_
>
> Do you have a question? Reply to this email, your answer goes to Olli Organisator.

### 5. Mo approves it

Mo clicks "Publiceer wijzigingen" / "Publish changes". It's on the website now, and the messages are gone.

Email to Olli:

> **Goedgekeurd / Approved: Repair Café Repareerhoek**
>
> Hallo Olli Organisator,
>
> Mo Manager heeft Repair Café Repareerhoek goedgekeurd en gepubliceerd:
>
> _link to the page on the website_
>
> Heb je een vraag? Beantwoord dan deze e-mail, je antwoord gaat naar Mo Manager.
>
> ---
>
> Hi Olli Organisator,
>
> Mo Manager approved and published Repair Café Repareerhoek:
>
> _link to the page on the website_
>
> Do you have a question? Reply to this email, your answer goes to Mo Manager.

## Changing it

### 6. Olli changes something

Olli changes the name to "Repareerhoek Dam" and saves a draft. The website still shows the old name. Nobody gets an email.

|      | Nederlands                                                                                         | English                                                                                     |
| ---- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Olli | Wat je hebt opgeslagen staat nog niet op de website. Dien het in ter goedkeuring als het klaar is. | What you saved isn't on the website yet. Submit it for approval when it's ready.            |
| Mo   | Er zijn wijzigingen die nog niet op de website staan. Publiceren zet ze ook op de website.         | There are changes that aren't on the website yet. Publishing also puts them on the website. |

From here until step 10, Mo also sees the link "Bekijk wat er veranderd is" / "See what changed", which compares it with what's on the website.

### 7. Olli submits the changes

|      | Nederlands                                                                                                                                                    | English                                                                                                                                                      |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Olli | Dit wacht op goedkeuring door een communitymanager. Je krijgt daar een e-mail over. Wat je intussen nog opslaat, wordt ook meegenomen.                        | This is waiting for approval by a community manager. You'll get an email about it. What you still save in the meantime is included.                          |
| Mo   | Een organisator heeft wijzigingen ingediend ter goedkeuring. Publiceren keurt ze goed en zet ze op de website. Moet er nog iets anders? Stuur dan commentaar. | An organiser submitted changes for approval. Publishing approves them and puts them on the website. Does something still need to change? Then send feedback. |

Email to Mo:

> **Ter goedkeuring / For approval: Repair Café Repareerhoek Dam**
>
> Hallo Mo Manager,
>
> Olli Organisator heeft wijzigingen aan Repair Café Repareerhoek Dam ingediend ter goedkeuring. Bekijk het, en publiceer het of stuur commentaar:
>
> _link to the edit page_
>
> Heb je een vraag? Beantwoord dan deze e-mail, je antwoord gaat naar Olli Organisator.
>
> ---
>
> Hi Mo Manager,
>
> Olli Organisator submitted changes to Repair Café Repareerhoek Dam for approval. Check it, and publish it or send feedback:
>
> _link to the edit page_
>
> Do you have a question? Reply to this email, your answer goes to Olli Organisator.

### 8. Mo sends feedback

Mo clicks "Commentaar sturen…" / "Send feedback…", writes "Klopt de naam?" and sends it. Both see the feedback below the message, under "Commentaar" / "Feedback".

|      | Nederlands                                                                                                               | English                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Olli | Dit is nog niet goedgekeurd. Pas het aan en dien het opnieuw in.                                                         | This isn't approved yet. Change it and submit it again.                                                          |
| Mo   | De organisatoren hebben commentaar gekregen en passen dit nog aan. Publiceren zet hun huidige wijzigingen op de website. | The organisers got feedback and still have to change this. Publishing puts their current changes on the website. |

Email to Olli:

> **Nog aanpassen / Needs changes: Repair Café Repareerhoek Dam**
>
> Hallo Olli Organisator,
>
> Mo Manager heeft de wijzigingen aan Repair Café Repareerhoek Dam nog niet goedgekeurd, met dit commentaar:
>
> Klopt de naam?
>
> Pas het hier aan, en dien het daarna opnieuw in:
>
> _link to the edit page_
>
> Heb je een vraag? Beantwoord dan deze e-mail, je antwoord gaat naar Mo Manager.
>
> ---
>
> Hi Olli Organisator,
>
> Mo Manager didn't approve the changes to Repair Café Repareerhoek Dam yet, with this feedback:
>
> Klopt de naam?
>
> Change it here, and submit it again after that:
>
> _link to the edit page_
>
> Do you have a question? Reply to this email, your answer goes to Mo Manager.

### 9. Olli changes it and submits it again

Olli changes the name to "Repareerhoek op de Dam" and submits it. The messages are the same as in step 7, but Mo also sees the earlier feedback, under "Eerder commentaar" / "Earlier feedback". Olli doesn't see it anymore.

Email to Mo:

> **Ter goedkeuring / For approval: Repair Café Repareerhoek op de Dam**
>
> Hallo Mo Manager,
>
> Olli Organisator heeft wijzigingen aan Repair Café Repareerhoek op de Dam ingediend ter goedkeuring. Bekijk het, en publiceer het of stuur commentaar:
>
> _link to the edit page_
>
> Heb je een vraag? Beantwoord dan deze e-mail, je antwoord gaat naar Olli Organisator.
>
> ---
>
> Hi Mo Manager,
>
> Olli Organisator submitted changes to Repair Café Repareerhoek op de Dam for approval. Check it, and publish it or send feedback:
>
> _link to the edit page_
>
> Do you have a question? Reply to this email, your answer goes to Olli Organisator.

### 10. Mo approves the changes

Mo clicks "Publiceer wijzigingen" / "Publish changes". The new name is on the website, and the messages are gone.

Email to Olli:

> **Goedgekeurd / Approved: Repair Café Repareerhoek op de Dam**
>
> Hallo Olli Organisator,
>
> Mo Manager heeft de wijzigingen aan Repair Café Repareerhoek op de Dam goedgekeurd en gepubliceerd:
>
> _link to the page on the website_
>
> Heb je een vraag? Beantwoord dan deze e-mail, je antwoord gaat naar Mo Manager.
>
> ---
>
> Hi Olli Organisator,
>
> Mo Manager approved and published the changes to Repair Café Repareerhoek op de Dam:
>
> _link to the page on the website_
>
> Do you have a question? Reply to this email, your answer goes to Mo Manager.

## Good to know

- All community managers get the emails about something to approve, or the admins when there are no community managers. All organisers of the Repair Café get the ones about feedback and approval, except for who did it.
- The texts for something new are also used for something that was taken off the website.
- When something new gets feedback, the message for Mo is a bit different: "De organisatoren hebben commentaar gekregen en passen dit nog aan. Publiceren maakt het nu al zichtbaar voor bezoekers." / "The organisers got feedback and still have to change this. Publishing makes it visible to visitors right away."
- Festivals work the same. In emails they're called by just their name.
