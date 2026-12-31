// Fills the demo database, see scripts/demo/index.mjs. Run by `npm run demo`.
import { randomBytes } from "node:crypto";
import config from "@payload-config";
import { getPayload } from "payload";
import {
  accounts,
  ASSISTANT_KEY,
  INVITATION_TOKEN,
  PASSWORD,
} from "../../scripts/demo/accounts.mjs";
import { isDemoDatabase } from "../../scripts/demo/utils.mjs";
import { addPages } from "../import/addPages";
import type { ApprovalAction } from "../fields/approval";
import type { OrganisedCollection } from "../pagePaths";
import type { Role } from "../roles";
import { getSampleCafes } from "../sample-data/cafes";
import { sampleDonationLinks } from "../sample-data/donations";
import { getSampleFestivals } from "../sample-data/festivals";
import {
  approvals,
  cafeChanges,
  festivalChanges,
  internal,
  unfinishedCafe,
} from "./data";
import { states } from "./states";

// Before connecting, since that already changes the tables. Everyone knows the passwords below.
if (!isDemoDatabase(process.env.DATABASE_URL))
  throw new Error("This only fills a demo database, use: npm run demo");

const payload = await getPayload({ config });
payload.logger.level = "warn";
const { totalDocs } = await payload.count({ collection: "users" });
if (totalDocs) throw new Error("This database already has users");

type Data = Record<string, unknown>;
type Change = {
  state: keyof typeof states;
  data?: Data;
  texts?: Record<string, { nl: string; en: string }>;
};

const inLocale = (texts: Change["texts"] = {}, locale: "nl" | "en") =>
  Object.fromEntries(
    Object.entries(texts).map(([field, text]) => [field, text[locale]]),
  );

const ids: Record<OrganisedCollection, Record<string, number>> = {
  cafes: {},
  festivals: {},
};

async function add(
  collection: OrganisedCollection,
  slug: string,
  nl: Data,
  en: Data,
  { state, data, texts }: Change = { state: "published" },
) {
  const { id } = await payload.create({
    collection,
    locale: "nl",
    draft: true,
    overrideAccess: true,
    // The sample data has made-up ids
    data: {
      ...nl,
      id: undefined,
      generateSlug: false,
      _status: "draft",
    } as never,
  });
  await payload.update({
    collection,
    id,
    locale: "en",
    draft: true,
    overrideAccess: true,
    data: { ...en, _status: "draft" } as never,
  });
  await states[state]({
    payload,
    collection,
    id,
    changes: {
      nl: { ...data, ...inLocale(texts, "nl") },
      en: inLocale(texts, "en"),
    },
  });
  ids[collection][slug] = id;
}

const cafesInEnglish = getSampleCafes("en");
for (const [index, cafe] of getSampleCafes("nl").entries()) {
  const { closedText, doRepair, dontRepair, moreInfo } = cafesInEnglish[index];
  await add(
    "cafes",
    cafe.slug,
    {
      ...cafe,
      internal: internal(cafe.name),
      // These go to example.org, but the CMS only accepts links to the real websites
      orgPage: undefined,
      instagram: undefined,
      facebook: undefined,
    },
    { closedText, doRepair, dontRepair, moreInfo },
    cafeChanges[cafe.slug],
  );
}
await add("cafes", unfinishedCafe.slug, unfinishedCafe, {}, { state: "draft" });

const festivalsInEnglish = getSampleFestivals("en");
for (const [index, festival] of getSampleFestivals("nl").entries())
  await add(
    "festivals",
    festival.slug,
    { ...festival },
    { description: festivalsInEnglish[index].description },
    festivalChanges[festival.slug],
  );

for (const [slug, link] of Object.entries(sampleDonationLinks))
  await payload.create({
    collection: "donations",
    overrideAccess: true,
    // One of them is still waiting for approval
    data: { cafe: ids.cafes[slug], link, approved: slug !== "de-tweede-kans" },
  });

await addPages(payload);

const getIds = (collection: OrganisedCollection, slugs: string[] = []) =>
  slugs.map((slug) => {
    const id = ids[collection][slug];
    if (!id) throw new Error(`There's no ${slug} in the ${collection}`);
    return id;
  });

const users: Record<string, number> = {};
const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
for (const account of accounts) {
  const isAssistant = account.role === "assistant";
  const hasPassword = !account.invited && !isAssistant;
  const { id } = await payload.create({
    collection: "users",
    overrideAccess: true,
    data: {
      name: account.name,
      email: account.email,
      phone: account.phone,
      role: account.role as Role,
      cafes: getIds("cafes", account.cafes),
      festivals: getIds("festivals", account.festivals),
      password: hasPassword ? PASSWORD : randomBytes(32).toString("base64url"),
      ...(isAssistant && { enableAPIKey: true, apiKey: ASSISTANT_KEY }),
    },
  });
  users[account.id] = id;
  // Like inviteEndpoint does
  if (account.invited)
    await payload.db.updateOne({
      collection: "users",
      id,
      data: {
        invitedUntil: nextWeek,
        resetPasswordToken: INVITATION_TOKEN,
        resetPasswordExpiration: nextWeek,
      },
    });
}

/** The same as the buttons in the CMS do. */
async function askApproval(
  action: ApprovalAction,
  account: string,
  collection: OrganisedCollection,
  slug: string,
  data: Data = {},
) {
  const user = await payload.findByID({
    collection: "users",
    id: users[account],
  });
  await payload.update({
    collection,
    id: ids[collection][slug],
    draft: true,
    overrideAccess: true,
    data: { ...data, _status: "draft" },
    req: {
      user: { ...user, collection: "users" },
      query: { approval: action },
    },
  });
}

// Otherwise the emails about these are shown while filling the database
payload.sendEmail = async () => {};
for (const { account, collection, slug, data, message } of approvals) {
  await askApproval("submit", account, collection, slug, data);
  if (message)
    await askApproval("send-back", "manager", collection, slug, {
      approvalMessage: message,
    });
}
process.exit(0);
