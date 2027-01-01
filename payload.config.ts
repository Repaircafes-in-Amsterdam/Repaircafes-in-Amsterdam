import path from "node:path";
import { fileURLToPath } from "node:url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { en } from "@payloadcms/translations/languages/en";
import { nl } from "@payloadcms/translations/languages/nl";
import { attachDatabasePool } from "@vercel/functions";
import { buildConfig } from "payload";
import { Cafes } from "./cms/collections/Cafes";
import { Donations } from "./cms/collections/Donations";
import { Festivals } from "./cms/collections/Festivals";
import { Pages } from "./cms/collections/Pages";
import { Redirects } from "./cms/collections/Redirects";
import { Users } from "./cms/collections/Users";
import { consoleEmail } from "./cms/consoleEmail";
import {
  getDatabaseUrl,
  getEmail,
  getOrigins,
  isLocalDatabase,
} from "./cms/environment";
import { passwordTexts } from "./cms/password";
import { startPage, theme } from "./cms/theme";
import { dutchCorrections, englishCorrections } from "./cms/translations";

// Not import.meta.dirname, Turbopack leaves that undefined
const dirname = path.dirname(fileURLToPath(import.meta.url));

export default buildConfig({
  admin: {
    user: Users.slug,
    // Initials. By default Payload asks Gravatar for a picture, which shares a hash of the email address.
    avatar: "default",
    dateFormat: "d MMM yyyy, HH:mm",
    // Twice as long as normal, since a message can list everything that's still wrong
    toast: { duration: 8000 },
    importMap: {
      baseDir: dirname,
      importMapFile: path.resolve(dirname, "app/(payload)/admin/importMap.js"),
    },
    meta: {
      titleSuffix: " - Repair Cafés in Amsterdam",
      icons: [{ rel: "icon", type: "image/svg+xml", url: "/icon.svg" }],
      // Instead of app/manifest.ts, so adding the admin to a home screen opens the admin, not the website
      manifest: "/admin/manifest.webmanifest",
    },
  },
  collections: [Cafes, Donations, Festivals, Pages, Redirects, Users].map(
    (collection) => ({
      ...collection,
      // Hides the API tab of documents, nobody needs it
      admin: { ...collection.admin, hideAPIURL: true },
    }),
  ),
  csrf: getOrigins(process.env),
  // On your own computer the tables follow the collections automatically ("push"),
  // on Vercel the build runs the migrations (see build:vercel in package.json).
  db: postgresAdapter({
    push: isLocalDatabase(process.env),
    pool: {
      connectionString: getDatabaseUrl(process.env),
      // Per server, and Vercel can run several at once.
      max: 5,
      // Vercel keeps a server awake this long after using the database, see onInit.
      idleTimeoutMillis: 5000,
    },
    migrationDir: path.resolve(dirname, "cms/migrations"),
  }),
  email:
    getEmail(process.env) ??
    (process.env.VERCEL_ENV ? undefined : consoleEmail),
  // Nothing uses GraphQL, so don't offer it as another way in.
  graphQL: { disable: true },
  // The languages of the admin itself, the first match with the browser is the default.
  i18n: {
    supportedLanguages: { nl, en },
    fallbackLanguage: "nl",
    translations: {
      nl: { ...dutchCorrections, validation: passwordTexts.nl },
      en: { ...englishCorrections, validation: passwordTexts.en },
    },
  },
  // The languages of the content. A text without a translation is shown in Dutch.
  localization: {
    locales: [
      { code: "nl", label: "Nederlands" },
      { code: "en", label: "English" },
    ],
    defaultLocale: "nl",
    fallback: true,
  },
  // Vercel pauses servers that have nothing to do, which also pauses the timer that closes unused
  // connections. This waits for that timer first. It does nothing outside Vercel.
  onInit: ({ db }) => attachDatabasePool(db.pool),
  plugins: [theme, startPage],
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "cms/payload-types.ts"),
  },
});
