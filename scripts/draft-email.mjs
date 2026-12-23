// Open an email as a draft in Thunderbird, to read, change and send by hand. This script can't send.
//
// The mail file is plain text and starts with front matter:
//   ---
//   to: someone@example.org, other@example.org
//   subject: Zijn jullie open op 30 december?
//   ---
//   Hallo,
//
// Preview, opens nothing:
//   npm run draft-email -- mails/drafts/example.txt
// Open in Thunderbird:
//   npm run draft-email -- mails/drafts/example.txt --open
import fs from "fs";
import { spawn } from "child_process";
import { parseArgs } from "util";

const FROM = "info@repaircafe.amsterdam";
const THUNDERBIRD = ["flatpak", "run", "org.mozilla.thunderbird_esr"];

const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: { open: { type: "boolean", default: false } },
});
if (!positionals.length) {
  console.error("Usage: npm run draft-email -- <file> [<file>] [--open]");
  process.exit(1);
}

function readMail(file) {
  const [, header, body] =
    fs
      .readFileSync(file, "utf8")
      .replaceAll("\r\n", "\n")
      .match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const get = (key) =>
    header?.match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1].trim();
  const to = get("to")
    ?.split(/[,;\s]+/)
    .filter(Boolean);
  const subject = get("subject");
  if (!to?.length || !subject || !body.trim())
    throw new Error(`${file} needs a "to", a "subject" and a text`);
  const invalid = to.find(
    (address) => !/^[^\s@'"<>]+@[^\s@'"<>]+$/.test(address),
  );
  if (invalid) throw new Error(`${file} has an invalid address: ${invalid}`);
  return { to, subject, body: body.trim() };
}

// Thunderbird puts values between single quotes and can't escape those, so they become typographic
// ones. It shows percent-encoding literally, so the text stays as it is.
const quote = (value) => `'${value.replaceAll("'", "’")}'`;
const escapeHtml = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

function getComposeArgument({ to, subject, body }) {
  return [
    `from=${quote(FROM)}`,
    `to=${quote(to.join(","))}`,
    `subject=${quote(subject)}`,
    "format=html",
    `body=${quote(escapeHtml(body).replaceAll("\n", "<br>"))}`,
  ].join(",");
}

const mails = positionals.map(readMail); // Read them all first, so a mistake opens nothing
for (const mail of mails) {
  console.log(
    `From: ${FROM}\nTo: ${mail.to.join(", ")}\nSubject: ${mail.subject}\n\n${mail.body}\n`,
  );
  if (!args.open) continue;
  const [command, ...rest] = THUNDERBIRD;
  const child = spawn(
    command,
    [...rest, "-compose", getComposeArgument(mail)],
    {
      detached: true,
      stdio: "ignore",
    },
  );
  child.on("error", (error) => {
    console.error(`Couldn't start Thunderbird: ${error.message}`);
    process.exitCode = 1;
  });
  child.unref();
  // Give Thunderbird a moment per window
  await new Promise((resolve) => setTimeout(resolve, 1500));
}
console.log(
  args.open
    ? "Handed to Thunderbird. Nothing is sent: check the window and send it yourself."
    : "Preview only. Add --open to open it in Thunderbird.",
);
