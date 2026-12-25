import path from "node:path";
import { fileURLToPath } from "node:url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { en } from "@payloadcms/translations/languages/en";
import { nl } from "@payloadcms/translations/languages/nl";
import { buildConfig } from "payload";
import { Cafes } from "./cms/collections/Cafes";
import { Festivals } from "./cms/collections/Festivals";
import { Redirects } from "./cms/collections/Redirects";
import { Users } from "./cms/collections/Users";
import { getEmail, getOrigins, isLocalDatabase } from "./cms/environment";

// Not import.meta.dirname, Turbopack leaves that undefined
const dirname = path.dirname(fileURLToPath(import.meta.url));

export default buildConfig({
  admin: {
    user: Users.slug,
    dateFormat: "d MMM yyyy, HH:mm",
    importMap: {
      baseDir: dirname,
      importMapFile: path.resolve(dirname, "app/(payload)/admin/importMap.js"),
    },
    meta: { titleSuffix: " - Repair Cafés in Amsterdam" },
  },
  collections: [Cafes, Festivals, Redirects, Users],
  csrf: getOrigins(process.env),
  // On your own computer the tables follow the collections automatically ("push"),
  // on Vercel the build runs the migrations (see build:vercel in package.json).
  db: postgresAdapter({
    push: isLocalDatabase(process.env),
    pool: {
      connectionString: process.env.DATABASE_URL || "",
      // Per server, and Vercel can run several at once.
      max: 5,
    },
    migrationDir: path.resolve(dirname, "cms/migrations"),
  }),
  email: getEmail(process.env),
  // Nothing uses GraphQL, so don't offer it as another way in.
  graphQL: { disable: true },
  // The languages of the admin itself, the first match with the browser is the default.
  i18n: { supportedLanguages: { nl, en }, fallbackLanguage: "nl" },
  // The languages of the content. A text without a translation is shown in Dutch.
  localization: {
    locales: [
      { code: "nl", label: "Nederlands" },
      { code: "en", label: "English" },
    ],
    defaultLocale: "nl",
    fallback: true,
  },
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "cms/payload-types.ts"),
  },
});
