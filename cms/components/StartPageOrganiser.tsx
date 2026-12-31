import { Button } from "@payloadcms/ui";
import { CalendarDays, Pencil, Plus, Wrench } from "lucide-react";
import { type OrganisedCollection, organisedCollections } from "../pagePaths";
import { getOwnItems, type OwnItem } from "../startPage";
import type { StartPageProps } from "./StartPage";

const TEXTS = {
  nl: {
    welcome: (name: string) => `Welkom, ${name}`,
    intro:
      "Vul de gegevens in en dien ze in. Een communitymanager kijkt ze na en zet ze op de website.",
    preventDoubles:
      "Staat je Repair Café al op de website? Voeg het dan niet nog een keer toe, maar vraag een communitymanager om je uit te nodigen.",
    edit: "Bewerken",
    message: "Commentaar",
    last: "Laatste datum",
    unnamed: "Zonder naam",
    cafes: {
      type: "Repair Café",
      about: "Voor een plek die regelmatig open is.",
      add: "Repair Café toevoegen",
      one: "Mijn Repair Café",
      several: "Mijn Repair Cafés",
      next: "Eerstvolgende opening",
      noNext: "Geen komende openingen",
    },
    festivals: {
      type: "Festival",
      about: "Voor iets op een of meer losse dagen.",
      add: "Festival toevoegen",
      one: "Mijn festival",
      several: "Mijn festivals",
      next: "Eerstvolgende datum",
      noNext: "Nog geen datum",
    },
  },
  en: {
    welcome: (name: string) => `Welcome, ${name}`,
    intro:
      "Fill in the details and submit them. A community manager checks them and puts them on the website.",
    preventDoubles:
      "Is your Repair Café already on the website? Then don't add it again, but ask a community manager to invite you.",
    edit: "Edit",
    message: "Feedback",
    last: "Last date",
    unnamed: "Without a name",
    cafes: {
      type: "Repair Café",
      about: "For a place that's open regularly.",
      add: "Add Repair Café",
      one: "My Repair Café",
      several: "My Repair Cafés",
      next: "Next opening",
      noNext: "No upcoming openings",
    },
    festivals: {
      type: "Festival",
      about: "For something on one or more separate days.",
      add: "Add festival",
      one: "My festival",
      several: "My festivals",
      next: "Next date",
      noNext: "No date yet",
    },
  },
};

// The same as in the menu, see cms/theme.ts
const ICONS = { cafes: Wrench, festivals: CalendarDays };

function CardHead({
  collection,
  title,
}: {
  collection: OrganisedCollection;
  title: string;
}) {
  const Icon = ICONS[collection];
  return (
    <div className="start-page__card-head">
      <span className="pt-dash__card-icon">
        <Icon aria-hidden />
      </span>
      <h3>{title}</h3>
    </div>
  );
}

function AddButton({
  adminRoute,
  collection,
  isPrimary,
  language,
}: Pick<StartPageProps, "adminRoute" | "language"> & {
  collection: OrganisedCollection;
  isPrimary?: boolean;
}) {
  return (
    <Button
      buttonStyle={isPrimary ? "primary" : "secondary"}
      el="link"
      icon={<Plus aria-hidden />}
      iconPosition="left"
      margin={false}
      size="small"
      to={`${adminRoute}/collections/${collection}/create`}
    >
      {TEXTS[language][collection].add}
    </Button>
  );
}

function Card({
  adminRoute,
  collection,
  item: { date, id, isOver, message, name, statuses },
  language,
}: Pick<StartPageProps, "adminRoute" | "language"> & {
  collection: OrganisedCollection;
  item: OwnItem;
}) {
  const t = TEXTS[language];
  const title = name || t.unnamed;
  return (
    <li className="pt-dash__card">
      <CardHead collection={collection} title={title} />
      <div className="start-page__statuses">
        {statuses.map(({ label, tone }) => (
          <span key={label} className="start-page__pill" data-tone={tone}>
            {label}
          </span>
        ))}
      </div>
      <p>
        <small>{isOver ? t.last : t[collection].next}</small>
        {date ?? t[collection].noNext}
      </p>
      {message && (
        <div className="approval-notice">
          <strong>{t.message}</strong>
          <blockquote>{message}</blockquote>
        </div>
      )}
      <Button
        aria-label={`${t.edit}: ${title}`}
        // Stands out when it's their turn
        buttonStyle={message ? "primary" : "secondary"}
        el="link"
        icon={<Pencil aria-hidden />}
        iconPosition="left"
        margin={false}
        size="small"
        to={`${adminRoute}/collections/${collection}/${id}`}
      >
        {t.edit}
      </Button>
    </li>
  );
}

/** Their own Repair Cafés and festivals, or how to start when there are none. */
export default async function StartPageOrganiser({
  adminRoute,
  language,
  payload,
  today,
  user,
}: StartPageProps) {
  const t = TEXTS[language];
  const lists = await Promise.all(
    organisedCollections.map(async (collection) => ({
      collection,
      items: await getOwnItems(payload, user, collection, language, today),
    })),
  );
  const total = lists.reduce((sum, { items }) => sum + items.length, 0);

  if (!total)
    return (
      <>
        <h1>{t.welcome(user.name.split(" ")[0])}</h1>
        <p>{t.intro}</p>
        <ul className="start-page__cards start-page__cards--wide">
          {organisedCollections.map((collection) => (
            <li key={collection} className="pt-dash__card">
              <CardHead collection={collection} title={t[collection].type} />
              <p>{t[collection].about}</p>
              <AddButton {...{ adminRoute, collection, language }} isPrimary />
            </li>
          ))}
        </ul>
        <p>{t.preventDoubles}</p>
      </>
    );

  // With a single one, adding more isn't what they came for
  const hasOwnButton = (items: OwnItem[]) => total > 1 && items.length > 0;
  const others = lists.filter(({ items }) => !hasOwnButton(items));
  return (
    <>
      {lists
        .filter(({ items }) => items.length > 0)
        .map(({ collection, items }) => (
          <section key={collection} className="start-page__own">
            <h2>{t[collection][items.length > 1 ? "several" : "one"]}</h2>
            <ul className="start-page__cards">
              {items.map((item) => (
                <Card
                  key={item.id}
                  {...{ adminRoute, collection, item, language }}
                />
              ))}
            </ul>
            {hasOwnButton(items) && (
              <AddButton {...{ adminRoute, collection, language }} />
            )}
          </section>
        ))}
      {others.length > 0 && (
        <div className="start-page__add">
          {others.map(({ collection }) => (
            <AddButton
              key={collection}
              {...{ adminRoute, collection, language }}
            />
          ))}
        </div>
      )}
    </>
  );
}
