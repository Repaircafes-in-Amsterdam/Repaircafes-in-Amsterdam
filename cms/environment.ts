// What depends on where this runs. Only takes the environment variables it needs, so it can be tested.
import { nodemailerAdapter } from "@payloadcms/email-nodemailer";
import { BASE_URL } from "@/app/constants";

type Env = Record<string, string | undefined>;

/** Whether the database is on this computer. If the address isn't clear, it isn't. */
export function isLocalDatabase({ DATABASE_URL = "" }: Env): boolean {
  const host = URL.parse(DATABASE_URL)?.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

/**
 * The address of the database, always checking its certificate. Neon's addresses have sslmode=require,
 * which pg treats the same for now, but it warns that a next version won't check the certificate.
 */
export function getDatabaseUrl({ DATABASE_URL = "" }: Env): string {
  return DATABASE_URL.replace(
    /([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/,
    "$1verify-full",
  );
}

/**
 * Where the admin can be used. Other websites can't use someone's login, and the link in a password
 * reset email always goes to one of these. Not limited on your own computer.
 */
export function getOrigins(env: Env): string[] {
  if (env.VERCEL_ENV === "production") return [new URL(BASE_URL).origin];
  // The address of this deployment, and the one of the branch
  return [env.VERCEL_URL, env.VERCEL_BRANCH_URL]
    .filter((host) => !!host)
    .map((host) => `https://${host}`);
}

/** Splits "Name <info@example.org>" */
export function parseSender(sender: string) {
  const [, name, address] = sender.match(/^"?(.*?)"?\s*<([^<>]+)>"?$/) ?? [];
  return address
    ? { name, address }
    : { name: "Repair Cafés in Amsterdam", address: sender };
}

/** For password resets. Uses the same settings as the mailing, see .env.local.example. */
export function getEmail(env: Env) {
  const { SMTP_HOST, SMTP_PORT = "587", SMTP_USER, SMTP_PASSWORD } = env;
  // On your own computer emails are only shown in the terminal, so testing never sends one
  if (!env.VERCEL_ENV) return;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD || !env.MAIL_FROM) return;

  const { name, address } = parseSender(env.MAIL_FROM.trim());
  return nodemailerAdapter({
    defaultFromName: name,
    defaultFromAddress: address,
    // Otherwise it connects to the mail server every time the website starts
    skipVerify: true,
    transportOptions: {
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: SMTP_PORT === "465", // otherwise upgraded with STARTTLS
      requireTLS: SMTP_PORT !== "465", // never fall back to plain text
      auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    },
  });
}
