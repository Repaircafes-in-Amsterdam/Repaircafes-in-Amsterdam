import fs from "node:fs";

/** The address of the live database, from LIVE_DATABASE_URL in .env.local. */
export default function getLiveDatabase() {
  // Doesn't replace variables that are already set
  if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
  const { LIVE_DATABASE_URL } = process.env;
  if (!LIVE_DATABASE_URL)
    throw new Error("Missing LIVE_DATABASE_URL, see .env.local.example");
  // Never show the address itself, it has the password
  const url = URL.parse(LIVE_DATABASE_URL);
  if (!url) throw new Error("LIVE_DATABASE_URL isn't a connection string");
  if (url.hostname.includes("-pooler"))
    throw new Error(
      'LIVE_DATABASE_URL should be the connection string with "Connection pooling" off',
    );
  return url;
}
