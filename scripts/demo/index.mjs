// Starts the website and the CMS with made-up Repair Cafés, festivals and accounts. Every folder, so also
// every git worktree, has its own database and port. It never uses the database or the email settings of
// .env.local, see getDemoEnv.
//
//   npm run demo
//   npm run demo -- --reset        starts over with new data
//   npm run demo -- --port 3300    instead of the first free one from 3200
//   npm run demo -- --host         also for others on the network, like your phone
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import { createServer } from "node:net";
import { networkInterfaces } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { accounts, INVITATION_TOKEN, PASSWORD } from "./accounts.mjs";
import {
  getDatabaseName,
  getDemoEnv,
  getNetworkAddresses,
  isDemoDatabaseName,
} from "./utils.mjs";

const FIRST_PORT = 3200;
const USER = "repaircafes";

/** Runs something and returns what it shows. */
function run(command, args, options) {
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

function dropDatabase(name) {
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

function prepareDatabase(folder, reset) {
  if (!run("docker", ["compose", "ps", "--quiet", "postgres"]))
    run("npm", ["run", "db:start"], { stdio: "inherit" });

  const databases = getDatabases();
  // Of worktrees that have been removed. The folder itself can still have some files.
  const isRemoved = ({ folder }) => !fs.existsSync(path.join(folder, ".git"));
  for (const old of databases.filter(isRemoved)) {
    dropDatabase(old.name);
    console.log(`Removed the demo database of ${old.folder}`);
  }

  const name = getDatabaseName(folder);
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

async function findPort() {
  let port = FIRST_PORT;
  while (!(await isFree(port))) port++;
  return port;
}

function showAccounts(port, addresses) {
  console.log(`
The demo, with only made-up data:

  Website  http://localhost:${port}
  CMS      http://localhost:${port}/admin

The password of all accounts is: ${PASSWORD}
Every account has its own address, so you can be logged in to several at once:
`);
  for (const { id, name, email, role, about, invited } of accounts) {
    console.log(`  ${email}  ${name}, ${role}${about ? `: ${about}` : ""}`);
    if (role !== "assistant")
      console.log(
        `    http://${id}-${port}.localhost:${port}/admin${invited ? `/reset/${INVITATION_TOKEN}` : ""}`,
      );
  }
  if (addresses.length) {
    console.log("\nOn your phone, or anything else on this network:\n");
    for (const address of addresses)
      console.log(`  http://${address}:${port}/admin`);
    console.log(`
For the invited account add /reset/${INVITATION_TOKEN} to it.
Everyone on this network can open it now, and the password isn't secret.`);
  }
  console.log(`
Emails aren't sent, they're shown here. Start over with: npm run demo -- --reset
`);
}

try {
  const { values } = parseArgs({
    options: {
      reset: { type: "boolean" },
      port: { type: "string" },
      host: { type: "boolean" },
    },
  });
  // Node.js also finds the packages of a folder above this one, which can be other versions
  if (!fs.existsSync("node_modules/payload"))
    throw new Error("First run: npm install");

  const env = prepareDatabase(process.cwd(), values.reset);
  const port = values.port ?? (await findPort());
  run("npm", ["run", "predev"], { env });
  const addresses = values.host ? getNetworkAddresses(networkInterfaces()) : [];
  if (values.host && !addresses.length)
    throw new Error("This computer isn't connected to a network");
  showAccounts(port, addresses);

  const server = spawn(
    process.execPath,
    [
      ...["node_modules/next/dist/bin/next", "dev", "--port", String(port)],
      // Everyone knows the passwords, so only for others on the network when asked
      ...(values.host ? [] : ["--hostname", "localhost"]),
    ],
    {
      env: { ...env, DEMO_ADDRESSES: addresses.join() },
      stdio: "inherit",
    },
  );
  // The terminal already sends Ctrl+C to both
  process.on("SIGINT", () => {});
  process.on("SIGTERM", () => server.kill());
  server.on("exit", (code) => process.exit(code ?? 0));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
