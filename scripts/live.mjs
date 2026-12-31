// Runs something on the live database, instead of the one on your computer. It uses LIVE_DATABASE_URL of
// .env.local: Neon's connection string with "Connection pooling" off.
//
//   npm run live -- migrate:status
//   npm run live -- migrate
//   npm run live -- import-cafes
//   npm run live -- import-festivals
//   npm run live -- import-pages
//   npm run live -- import-menu
//   npm run live -- create-admin "Name" name@example.org
//
// For a backup use: npm run db:backup-live
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import getLiveDatabase from "./getLiveDatabase.mjs";

const COMMANDS = {
  "migrate:status": ["migrate:status"],
  migrate: ["migrate"],
  "import-cafes": ["run", "cms/import/cafes.ts"],
  "import-festivals": ["run", "cms/import/festivals.ts"],
  "import-pages": ["run", "cms/import/pages.ts"],
  "import-menu": ["run", "cms/import/menu.ts"],
  "create-admin": ["run", "cms/createAdmin.ts"],
};

try {
  const [command, ...args] = process.argv.slice(2);
  if (!Object.hasOwn(COMMANDS, command ?? ""))
    throw new Error(
      `Use npm run live -- <command>, with one of: ${Object.keys(COMMANDS).join(", ")}`,
    );
  const url = getLiveDatabase();

  if (command !== "migrate:status") {
    const prompt = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    const answer = await prompt.question(
      `This changes the live database at ${url.hostname}. Type "live" to continue: `,
    );
    prompt.close();
    if (answer.trim() !== "live") throw new Error("Stopped, nothing changed");
  }

  const { status, error } = spawnSync(
    "npx",
    ["payload", ...COMMANDS[command], ...args],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        DATABASE_URL: url.href,
        // Otherwise Payload can change the tables without migrations
        NODE_ENV: "production",
      },
    },
  );
  if (error) throw error;
  process.exit(status ?? 1);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
