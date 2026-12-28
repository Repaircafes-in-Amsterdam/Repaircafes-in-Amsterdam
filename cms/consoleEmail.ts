import type { EmailAdapter } from "payload";

/**
 * Shows emails in the terminal instead of sending them, with the links to choose a password. Payload's own
 * one only shows the subject. Only for your own computer, since those links give access to an account.
 */
export const consoleEmail: EmailAdapter = () => ({
  name: "terminal",
  defaultFromAddress: "info@example.org",
  defaultFromName: "Repair Cafés in Amsterdam",
  sendEmail: async ({ to, subject, text, html }) => {
    console.log(
      `\nEmail to ${JSON.stringify(to)}, not sent\n${subject}\n\n${text ?? html}\n`,
    );
  },
});
