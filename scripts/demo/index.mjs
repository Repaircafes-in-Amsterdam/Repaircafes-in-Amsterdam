// Starts the website and the CMS with made-up Repair Cafés, festivals and accounts. Every folder, so also
// every git worktree, has its own database and port. It never uses the database or the email settings of
// .env.local, see getDemoEnv.
//
//   npm run demo
//   npm run demo -- --reset        starts over with new data
//   npm run demo -- --port 3300    instead of the first free one from 3200
//   npm run demo -- --host         also for others on the network, like your phone
import { spawn } from "node:child_process";
import { networkInterfaces } from "node:os";
import { parseArgs } from "node:util";
import { accounts, INVITATION_TOKEN, PASSWORD } from "./accounts.mjs";
import { findPort, prepareDatabase, run } from "./server.mjs";
import { getNetworkAddresses } from "./utils.mjs";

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
  const env = prepareDatabase(process.cwd(), { reset: values.reset });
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
