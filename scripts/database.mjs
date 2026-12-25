// Backs up and restores the local database of docker-compose.yml, whatever DATABASE_URL is. It can also
// download a backup of the live database, but never changes that one. Backups have private details of the
// Repair Cafés, so they're gitignored.
//
//   npm run db:backup
//   npm run db:backup-live                     needs LIVE_DATABASE_URL, see .env.local.example
//   npm run db:restore                         lists the backups
//   npm run db:restore -- backups/<file>       backs up the current data first
//   npm run db:restore -- backups/<file> --database repaircafes_old
//                                              restores next to the current data, to look something up
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import getLiveDatabase from "./getLiveDatabase.mjs";

const FOLDER = "backups";
const USER = "repaircafes";
const DATABASE = "repaircafes";

function run(
  command,
  { input = "ignore", output = "inherit", env = {} } = {},
) {
  const { status, error } = spawnSync(
    "docker",
    [
      ...["compose", "exec", "--no-TTY"],
      // Only their names, so a password isn't visible in the list of processes
      ...Object.keys(env).flatMap((name) => ["--env", name]),
      ...["postgres", ...command],
    ],
    {
      stdio: [input, output, "inherit"],
      env: { ...process.env, ...env },
    },
  );
  if (error) throw error;
  if (status !== 0)
    throw new Error(
      `${command[0]} failed, see the message above. If the database isn't running, start it with: npm run db:start`,
    );
}

const sql = (...statements) =>
  run(
    [
      ...["psql", "--username", USER, "--dbname", "postgres", "--quiet"],
      ...["--set", "ON_ERROR_STOP=1"],
      // Without the notices about databases that don't exist
      ...["--command", "SET client_min_messages = warning"],
      ...statements.flatMap((statement) => ["--command", statement]),
    ],
    { output: "ignore" },
  );

function save(name, command, env) {
  fs.mkdirSync(FOLDER, { recursive: true, mode: 0o700 });
  const time = Temporal.Now.plainDateTimeISO()
    .toString({ smallestUnit: "second" })
    .replace("T", "_")
    .replaceAll(":", "-");
  const file = path.join(FOLDER, `${name}_${time}.dump`);
  const unfinished = `${file}.unfinished`;

  // Only readable by you
  const output = fs.openSync(unfinished, "wx", 0o600);
  try {
    run(command, { output, env });
    fs.renameSync(unfinished, file);
  } finally {
    fs.closeSync(output);
    fs.rmSync(unfinished, { force: true });
  }
  console.log(`Saved ${file}`);
}

const backup = () =>
  save(DATABASE, [
    ...["pg_dump", "--username", USER, "--format", "custom", DATABASE],
  ]);

// With the pg_dump of the local database, so that has to be running
function backupLive() {
  const url = getLiveDatabase();
  save(
    "live",
    // Without the users of Neon, which don't exist here
    ["pg_dump", "--format", "custom", "--no-owner", "--no-privileges"],
    {
      PGHOST: url.hostname,
      PGPORT: url.port || "5432",
      PGUSER: decodeURIComponent(url.username),
      PGPASSWORD: decodeURIComponent(url.password),
      PGDATABASE: url.pathname.slice(1),
      PGSSLMODE: url.searchParams.get("sslmode") ?? "require",
    },
  );
}

function restore(file, database) {
  if (!/^[a-z][a-z0-9_]*$/.test(database) || database === "postgres")
    throw new Error(`Can't use ${database} as the name of a database`);

  // Restore next to the current database and swap them once that worked, so a broken backup changes nothing
  const restored = `${database}_restoring`;
  const input = fs.openSync(file, "r");
  try {
    sql(
      `DROP DATABASE IF EXISTS ${restored} WITH (FORCE)`,
      `CREATE DATABASE ${restored}`,
    );
    run(
      [
        ...["pg_restore", "--username", USER, "--dbname", restored],
        ...["--exit-on-error", "--no-owner"],
      ],
      { input },
    );
    if (database === DATABASE) backup();
    sql(
      `DROP DATABASE IF EXISTS ${database} WITH (FORCE)`,
      `ALTER DATABASE ${restored} RENAME TO ${database}`,
    );
  } catch (error) {
    sql(`DROP DATABASE IF EXISTS ${restored} WITH (FORCE)`);
    throw error;
  } finally {
    fs.closeSync(input);
  }
  console.log(
    `Restored ${file} to the database ${database}. Restart \`npm run dev\` if it's running.`,
  );
}

function list() {
  const files = fs.existsSync(FOLDER)
    ? fs.readdirSync(FOLDER).filter((file) => file.endsWith(".dump"))
    : [];
  console.log(
    files.length
      ? `Choose one: npm run db:restore -- <file>\n${files
          .sort()
          .reverse()
          .map((file) => path.join(FOLDER, file))
          .join("\n")}`
      : "There are no backups yet, make one with: npm run db:backup",
  );
}

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { database: { type: "string", default: DATABASE } },
  });
  const [command, file] = positionals;
  if (command === "backup") backup();
  else if (command === "backup-live") backupLive();
  else if (command === "restore" && file) restore(file, values.database);
  else if (command === "restore") list();
  else throw new Error("Use npm run db:backup, db:backup-live or db:restore");
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
