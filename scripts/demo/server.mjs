// The database and port of the demo, also used by scripts/cms-screenshots.mjs
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { getDatabaseName, getDemoEnv, isDemoDatabaseName } from "./utils.mjs";

const FIRST_PORT = 3200;
const USER = "repaircafes";

/** Runs something and returns what it shows. */
export function run(command, args, options) {
  const { status, error, stdout } = spawnSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
    ...options,
  });
  if (error?.code === "ENOENT")
    throw new Error(`This needs ${command}, see the README`);
  if (error) throw error;
  if (status !== 0) throw new Error(`${command} failed, see above`);
  return stdout?.trim();
}

/** Always the server of docker-compose.yml, and never connected to a database with real data. */
const sql = (statement) =>
  run("docker", [
    ...["compose", "exec", "--no-TTY", "postgres"],
    ...["psql", "--username", USER, "--dbname", "postgres", "--quiet"],
    ...["--no-align", "--tuples-only", "--set", "ON_ERROR_STOP=1"],
    // Without the notices about databases that don't exist
    ...["--command", "SET client_min_messages = warning"],
    ...["--command", statement],
  ]);

const quote = (text) => `'${text.replaceAll("'", "''")}'`;

export function dropDatabase(name) {
  if (!isDemoDatabaseName(name))
    throw new Error(`${name} isn't a demo database`);
  sql(`DROP DATABASE IF EXISTS ${name}`);
}

/** The demo databases that are ready, with their folder. That's saved as their description. */
function getDatabases() {
  const rows = sql(
    "SELECT datname || ' ' || shobj_description(oid, 'pg_database') FROM pg_database WHERE shobj_description(oid, 'pg_database') IS NOT NULL",
  );
  return rows
    .split("\n")
    .map((row) => {
      const [name] = row.split(" ", 1);
      return { name, folder: row.slice(name.length + 1) };
    })
    .filter(({ name }) => isDemoDatabaseName(name));
}

/**
 * Starts the database server and fills a demo database when needed. Returns the environment to use it.
 * With a suffix it's another database than the one of `npm run demo` in the same folder, and the databases
 * of removed worktrees are left alone.
 */
export function prepareDatabase(folder, { reset = false, suffix = "" } = {}) {
  // Node.js also finds the packages of a folder above this one, which can be other versions
  if (!fs.existsSync("node_modules/payload"))
    throw new Error("First run: npm install");

  if (!run("docker", ["compose", "ps", "--quiet", "postgres"]))
    run("npm", ["run", "db:start"], { stdio: "inherit" });

  const databases = getDatabases();
  // Of worktrees that have been removed. The folder itself can still have some files.
  const isRemoved = ({ folder }) => !fs.existsSync(path.join(folder, ".git"));
  for (const old of suffix ? [] : databases.filter(isRemoved)) {
    dropDatabase(old.name);
    console.log(`Removed the demo database of ${old.folder}`);
  }

  const name = getDatabaseName(folder, suffix);
  // Like 127.0.0.1:5433
  const host = run("docker", ["compose", "port", "postgres", "5432"]);
  const env = getDemoEnv(
    process.env,
    `postgresql://${USER}:${USER}@${host}/${name}`,
  );
  if (!reset && databases.some((database) => database.name === name))
    return env;

  console.log("Filling the demo database, this takes a moment...");
  // Also when filling it stopped halfway before
  dropDatabase(name);
  sql(`CREATE DATABASE ${name}`);
  run("npx", ["payload", "run", "cms/demo/seed.ts"], { env, stdio: "inherit" });
  sql(`COMMENT ON DATABASE ${name} IS ${quote(folder)}`);
  return env;
}

const isFree = (port) =>
  new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(false));
    server.listen(port, () => server.close(() => resolve(true)));
  });

export async function findPort() {
  let port = FIRST_PORT;
  while (!(await isFree(port))) port++;
  return port;
}
