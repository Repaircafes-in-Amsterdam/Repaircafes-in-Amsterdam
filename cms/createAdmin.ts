// Creates an admin: `npm run create-admin -- "Name" name@example.org`. For the live database use
// `npm run live -- create-admin`. The password is random and isn't shown to anyone, so choose one with
// "Forgot password" in the admin.
import { randomBytes } from "node:crypto";
import config from "@payload-config";
import { getPayload } from "payload";

const [name, email] = process.argv.slice(-2);
if (!name || !email?.includes("@")) {
  console.error('Use: npm run create-admin -- "Name" name@example.org');
  process.exit(1);
}

const payload = await getPayload({ config });
await payload.create({
  collection: "users",
  overrideAccess: true,
  data: {
    name,
    email,
    role: "admin",
    password: randomBytes(32).toString("base64url"),
  },
});
console.log(
  'Created the admin. Choose a password with "Forgot password" on the login page of the admin.',
);
process.exit();
