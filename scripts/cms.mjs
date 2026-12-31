// Reads the CMS and saves drafts, with the API key of an assistant. See docs/cms-assistant.md.
// The CMS itself makes sure this can't publish or delete anything.
//
//   npm run cms -- list cafes [text] [--json]
//   npm run cms -- get cafes jeltje [--locale en]
//   npm run cms -- address "Balistraat 48"
// Show what would change, saves nothing:
//   npm run cms -- save cafes jeltje changes.json [--locale en]
// Save it as a draft, with the code that was shown. It only works while the old and new values are the same:
//   npm run cms -- save cafes jeltje changes.json --yes 1a2b3c4d
// "new" instead of a slug or id makes a new one. Instead of cafes it can also be festivals or pages.
// The texts of pages are Markdown, see scripts/cms/richText.mjs.
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { describeRows, fromReadable, toReadable } from "./cms/pages.mjs";

const KEY_FILE = path.join(
  os.homedir(),
  ".config/repaircafe/cms-assistant.key",
);
/** With the field that has the name */
const COLLECTIONS = { cafes: "name", festivals: "name", pages: "title" };
const LOCALES = ["nl", "en"];

const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    json: { type: "boolean", default: false },
    locale: { type: "string", default: "nl" },
    yes: { type: "string" },
  },
});

const isObject = (value) =>
  !!value && typeof value === "object" && !Array.isArray(value);

function getBaseUrl() {
  const url = new URL(process.env.CMS_URL || "https://repaircafe.amsterdam");
  // Never send the key over a connection others can read
  if (url.protocol !== "https:" && url.hostname !== "localhost")
    throw new Error("CMS_URL should start with https://");
  return url.origin;
}

function getKey() {
  if (process.env.CMS_API_KEY) return process.env.CMS_API_KEY;
  if (!fs.existsSync(KEY_FILE))
    throw new Error(`Missing ${KEY_FILE}, see docs/cms-assistant.md`);
  return fs.readFileSync(KEY_FILE, "utf8").trim();
}

async function request(route, params = {}, options = {}) {
  const url = new URL(`/api${route}`, getBaseUrl());
  url.search = new URLSearchParams(params);
  const response = await fetch(url, {
    ...options,
    // A redirect could send the key somewhere else
    redirect: "error",
    headers: {
      Authorization: `users API-Key ${getKey()}`,
      "Accept-Language": "nl",
      "Content-Type": "application/json",
    },
  });
  const body = await response.json().catch(() => ({}));
  if (response.ok) return body;
  const messages = (body.errors ?? []).flatMap(({ message, data }) => [
    message,
    ...(data?.errors ?? []).map(({ label, path, message }) =>
      [label ?? path, message].filter(Boolean).join(": "),
    ),
  ]);
  throw new Error(
    [`The CMS answered ${response.status}`, ...messages, body.error]
      .filter(Boolean)
      .join("\n  "),
  );
}

// A key that doesn't work gets what visitors get, instead of an error
async function checkKey() {
  const { user } = await request("/users/me");
  if (user?.role !== "assistant")
    throw new Error("The API key isn't one of an assistant, or is revoked");
}

/** The latest version, also when that isn't published. Without texts of another language. */
async function find(collection, idOrSlug, locale = args.locale) {
  const field = /^\d+$/.test(idOrSlug) ? "id" : "slug";
  const { docs } = await request(`/${collection}`, {
    [`where[${field}][equals]`]: idOrSlug,
    depth: 0,
    draft: true,
    locale,
    "fallback-locale": "none",
  });
  if (!docs.length) throw new Error(`No ${collection} with ${idOrSlug}`);
  return docs[0];
}

async function list(collection, text = "") {
  const nameField = COLLECTIONS[collection];
  const { docs } = await request(`/${collection}`, {
    depth: 0,
    draft: true,
    limit: 0,
    locale: args.locale,
    sort: nameField,
    ...(text && { [`where[${nameField}][like]`]: text }),
  });
  if (args.json) return console.log(JSON.stringify(toReadable(docs), null, 2));
  for (const doc of docs)
    console.log(
      [
        doc.id,
        doc.slug,
        doc[nameField],
        doc.websiteStatus ?? doc._status,
        doc.verified === false && "not confirmed",
      ]
        .filter(Boolean)
        .join(" | "),
    );
  console.log(`${docs.length} ${collection}`);
}

/** Every value that's different, by its path. Rows of a list are only compared as a whole. */
function compare(changes, current, prefix = "") {
  return Object.entries(changes).flatMap(([name, value]) => {
    const old = current?.[name];
    const fieldPath = prefix + name;
    if (isObject(value) && (isObject(old) || old === undefined))
      return compare(value, old, `${fieldPath}.`);
    return isDeepStrictEqual(value, old) ? [] : [{ fieldPath, old, value }];
  });
}

/** The paths that aren't saved as asked. Rows get an id, and every field that's left out gets a value. */
function findUnsaved(value, saved, fieldPath) {
  const isList = Array.isArray(value);
  if (isList && (!Array.isArray(saved) || value.length !== saved.length))
    return [fieldPath];
  if (isList || isObject(value))
    return Object.entries(value).flatMap(([name, item]) =>
      findUnsaved(item, saved?.[name], `${fieldPath}.${name}`),
    );
  return (value ?? null) === (saved ?? null) ? [] : [fieldPath];
}

const getByPath = (doc, fieldPath) =>
  fieldPath.split(".").reduce((item, name) => item?.[name], doc);

const isPageContent = (collection, fieldPath) =>
  collection === "pages" && fieldPath === "content";

const show = (value) => JSON.stringify(value, null, 2) ?? "(nothing)";

async function save(collection, idOrSlug, file) {
  const input = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!isObject(input) || !Object.keys(input).length)
    throw new Error(`${file} should have an object with fields`);

  const isNew = idOrSlug === "new";
  const current = isNew ? undefined : await find(collection, idOrSlug);
  const changes = collection === "pages" ? fromReadable(input, current) : input;
  const differences = compare(changes, current);
  if (!differences.length) return console.log("Nothing would change");

  // Payload ignores these without saying so. One without a translation is only there in the other language.
  let unknown = isNew ? [] : differences.filter(({ old }) => old === undefined);
  if (unknown.length) {
    const otherLocale = LOCALES.find((locale) => locale !== args.locale);
    const other = await find(collection, String(current.id), otherLocale);
    unknown = unknown.filter(
      ({ fieldPath }) => getByPath(other, fieldPath) === undefined,
    );
  }
  if (unknown.length)
    throw new Error(
      `Not a field, or not available: ${unknown.map(({ fieldPath }) => fieldPath).join(", ")}`,
    );

  console.log(
    isNew
      ? `New in ${collection}`
      : `${current[COLLECTIONS[collection]] ?? `${collection} ${current.id}`}, ${args.locale}`,
  );
  for (const { fieldPath, old, value } of differences)
    console.log(
      isPageContent(collection, fieldPath)
        ? `\n${describeRows(value, old ?? [], fieldPath).join("\n\n") || `${fieldPath}: only empty fields`}`
        : `\n${fieldPath}\n  old: ${show(old)}\n  new: ${show(value)}`,
    );
  if (current?._status === "draft")
    console.log(
      "\nNote: this already has unpublished changes, or isn't published. Publishing includes those.",
    );

  // Someone can edit it while waiting for approval, and a list is replaced as a whole
  const code = createHash("sha256")
    .update(JSON.stringify([collection, current?.id, args.locale, differences]))
    .digest("hex")
    .slice(0, 8);
  if (args.yes === undefined)
    return console.log(`\nNothing saved, add --yes ${code} to save a draft`);
  if (args.yes !== code)
    throw new Error(
      `\nNothing saved: these aren't the values that code was for. Ask for approval again, then use --yes ${code}`,
    );

  const { doc } = await request(
    isNew ? `/${collection}` : `/${collection}/${current.id}`,
    { depth: 0, draft: true, locale: args.locale, "fallback-locale": "none" },
    { method: isNew ? "POST" : "PATCH", body: JSON.stringify(changes) },
  );
  const saved = await find(collection, String(doc.id));
  for (const { fieldPath, value } of differences) {
    const unsaved = findUnsaved(value, getByPath(saved, fieldPath), fieldPath);
    // Not the whole content of a page
    const paths = isPageContent(collection, fieldPath) ? unsaved : [fieldPath];
    if (unsaved.length)
      for (const path of paths)
        console.log(
          `\nSaved differently: ${path}\n  ${show(getByPath(saved, path))}`,
        );
  }
  console.log(
    `\nSaved a draft. Check and publish it: ${getBaseUrl()}/admin/collections/${collection}/${doc.id}?locale=${args.locale}`,
  );
}

try {
  const [command, ...rest] = positionals;
  const [collection, idOrSlug, file] = rest;
  const isRight =
    LOCALES.includes(args.locale) &&
    (command === "address"
      ? rest.length === 1
      : Object.hasOwn(COLLECTIONS, collection) &&
        ((command === "list" && rest.length <= 2) ||
          (command === "get" && rest.length === 2) ||
          (command === "save" && rest.length === 3)));
  if (!isRight)
    throw new Error("Use list, get, save or address, see scripts/cms.mjs");

  await checkKey();
  if (command === "list") await list(collection, idOrSlug);
  else if (command === "save") await save(collection, idOrSlug, file);
  else
    console.log(
      show(
        command === "get"
          ? toReadable(await find(collection, idOrSlug))
          : await request("/cafes/lookup-address", { address: collection }),
      ),
    );
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
