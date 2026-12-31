import type { PayloadRequest } from "payload";
import { findManagers, findUsers } from "./approvalEmails";
import { getAdminUrl, getTitle, LANGUAGES, sendLines } from "./email";
import type { Donation } from "./payload-types";

export type DonationEvent = "submitted" | "approved" | "changed" | "removed";

const TEXTS = {
  nl: {
    greeting: (name: string) => `Hallo ${name},`,
    submitted: {
      subject: "Betaallink ter goedkeuring",
      intro: (who: string, title: string) =>
        `${who} wil donaties ontvangen voor ${title}, met deze betaallink:`,
      action:
        "Controleer of de link klopt, en zet dan het vinkje bij Goedgekeurd. Latere wijzigingen werken meteen, daar krijg je een e-mail over. Dat doe je hier:",
    },
    approved: {
      subject: "Betaallink goedgekeurd",
      intro: (who: string, title: string) =>
        `${who} heeft de betaallink van ${title} goedgekeurd:`,
      action:
        'De vaste donatielink en de QR-code staan bij "Donaties". Verandert de betaallink? Pas hem dan daar aan, de QR-code blijft hetzelfde:',
    },
    changed: {
      subject: "Betaallink gewijzigd",
      intro: (who: string, title: string) =>
        `${who} heeft de betaallink van ${title} gewijzigd. Donaties gaan vanaf nu naar:`,
      action: 'Klopt dit niet? Pas het dan aan bij "Donaties":',
    },
    removed: {
      subject: "Betaallink verwijderd",
      intro: (who: string, title: string) =>
        `${who} heeft de betaallink van ${title} verwijderd. De donatielink en de QR-code werken nu niet meer.`,
      action: 'Klopt dit niet? Vul dan een nieuwe in bij "Donaties":',
    },
    reply: (who: string) =>
      `Heb je een vraag? Beantwoord dan deze e-mail, je antwoord gaat naar ${who}.`,
  },
  en: {
    greeting: (name: string) => `Hi ${name},`,
    submitted: {
      subject: "Payment link for approval",
      intro: (who: string, title: string) =>
        `${who} wants to receive donations for ${title}, with this payment link:`,
      action:
        "Check whether the link is right, and then tick Approved. Later changes work immediately, you'll get an email about those. Do that here:",
    },
    approved: {
      subject: "Payment link approved",
      intro: (who: string, title: string) =>
        `${who} approved the payment link of ${title}:`,
      action:
        'The permanent donation link and the QR code are at "Donations". Does the payment link change? Change it there, the QR code stays the same:',
    },
    changed: {
      subject: "Payment link changed",
      intro: (who: string, title: string) =>
        `${who} changed the payment link of ${title}. From now on donations go to:`,
      action: 'Isn\'t this right? Change it at "Donations":',
    },
    removed: {
      subject: "Payment link removed",
      intro: (who: string, title: string) =>
        `${who} removed the payment link of ${title}. The donation link and the QR code no longer work.`,
      action: 'Isn\'t this right? Enter a new one at "Donations":',
    },
    reply: (who: string) =>
      `Do you have a question? Reply to this email, your answer goes to ${who}.`,
  },
};

/**
 * Whoever changes the link decides where the donations go, so the others always hear about it. An email
 * that can't be sent doesn't undo the change, so that's only logged.
 */
export async function sendDonationEmails(
  req: PayloadRequest,
  event: DonationEvent,
  { id, cafe, link }: Donation,
) {
  const { payload, user } = req;
  const logError = (err: unknown) =>
    payload.logger.error({ err, msg: `Couldn't send an email (${event})` });
  if (!user) return;

  try {
    const cafeId = typeof cafe === "object" ? cafe.id : cafe;
    const { name } = await payload.findByID({
      collection: "cafes",
      id: cafeId,
      depth: 0,
      draft: true,
      overrideAccess: true,
      req,
      select: { name: true },
    });
    const [managers, organisers] = await Promise.all([
      event === "approved" ? [] : findManagers(req),
      event === "submitted" ? [] : findUsers(req, { cafes: { in: [cafeId] } }),
    ]);
    // A manager can be an organiser too
    const recipients = new Map(
      [...managers, ...organisers].map((one) => [one.id, one]),
    );
    recipients.delete(user.id as number);

    const who = user.name || user.email;
    const admin = `${getAdminUrl(req)}/collections`;
    const editUrl =
      event === "submitted"
        ? `${admin}/donations/${id}`
        : `${admin}/cafes/${cafeId}`;
    const subject = LANGUAGES.map(
      (language) => TEXTS[language][event].subject,
    ).join(" / ");

    // Separately, so they don't get each other's address
    const results = await Promise.allSettled(
      [...recipients.values()].map((recipient) =>
        sendLines(
          req,
          recipient.email,
          `${subject}: ${getTitle("cafes", name, "nl")}`,
          LANGUAGES.map((language) => {
            const t = TEXTS[language];
            return [
              t.greeting(recipient.name),
              t[event].intro(who, getTitle("cafes", name, language)),
              ...(link ? [link] : []),
              t[event].action,
              editUrl,
              t.reply(who),
            ];
          }),
          editUrl,
          user.email,
        ),
      ),
    );
    for (const result of results)
      if (result.status === "rejected") logError(result.reason);
  } catch (err) {
    logError(err);
  }
}
