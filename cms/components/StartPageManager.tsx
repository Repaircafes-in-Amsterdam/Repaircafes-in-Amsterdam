import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { organisedCollections } from "../pagePaths";
import {
  getWaiting,
  getWithoutOrganiser,
  type WaitingItem,
} from "../startPage";
import { formatRecent } from "../utils/formatRecent";
import type { StartPageProps } from "./StartPage";

const TEXTS = {
  nl: {
    waiting: "Wacht op goedkeuring",
    nothingWaiting: "Niets, alles is bekeken.",
    columns: {
      name: "Naam",
      type: "Soort",
      change: "Wat",
      organisers: "Organisatoren",
      updatedAt: "Aangepast op",
    },
    types: { cafes: "Repair Café", festivals: "Festival" },
    new: "Nieuw",
    changes: "Wijzigingen",
    view: "Bekijk",
    unnamed: "Zonder naam",
    without: "Nog zonder organisator",
    invite: "Open er een om de organisator uit te nodigen.",
    lists: { cafes: "Repair Cafés", festivals: "Komende festivals" },
    allHaveOne: "Geen, ze hebben allemaal een organisator.",
  },
  en: {
    waiting: "Waiting for approval",
    nothingWaiting: "Nothing, everything is checked.",
    columns: {
      name: "Name",
      type: "Type",
      change: "What",
      organisers: "Organisers",
      updatedAt: "Changed on",
    },
    types: { cafes: "Repair Café", festivals: "Festival" },
    new: "New",
    changes: "Changes",
    view: "View",
    unnamed: "Without a name",
    without: "Without an organiser",
    invite: "Open one to invite its organiser.",
    lists: { cafes: "Repair Cafés", festivals: "Upcoming festivals" },
    allHaveOne: "None, they all have an organiser.",
  },
};

function WaitingTable({
  adminRoute,
  items,
  language,
  today,
}: Pick<StartPageProps, "adminRoute" | "language" | "today"> & {
  items: WaitingItem[];
}) {
  const t = TEXTS[language];
  return (
    <div className="start-page__waiting table">
      <table>
        <thead>
          <tr>
            {Object.values(t.columns).map((label) => (
              <th key={label}>{label}</th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map(
            ({ collection, id, isNew, name, organisers, updatedAt }) => (
              <tr key={`${collection}-${id}`}>
                <td>
                  <strong>{name || t.unnamed}</strong>
                </td>
                <td>
                  <span className="start-page__pill">
                    {t.types[collection]}
                  </span>
                </td>
                <td>{isNew ? t.new : t.changes}</td>
                <td>{organisers.join(", ")}</td>
                <td>{formatRecent(updatedAt, language, today)}</td>
                <td>
                  <Link
                    aria-label={`${t.view}: ${name || t.unnamed}`}
                    href={`${adminRoute}/collections/${collection}/${id}`}
                    prefetch={false}
                  >
                    {t.view}
                  </Link>
                </td>
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}

/** What community managers have to do: check what's submitted, and invite organisers. */
export default async function StartPageManager({
  adminRoute,
  language,
  payload,
  today,
}: StartPageProps) {
  const t = TEXTS[language];
  const [waiting, withoutOrganiser] = await Promise.all([
    getWaiting(payload),
    getWithoutOrganiser(payload, today),
  ]);
  return (
    <>
      <section>
        <h2>
          {t.waiting} {waiting.length > 0 && <small>{waiting.length}</small>}
        </h2>
        {waiting.length > 0 ? (
          <WaitingTable items={waiting} {...{ adminRoute, language, today }} />
        ) : (
          <p className="pt-dash__card start-page__done">
            <CircleCheck aria-hidden />
            {t.nothingWaiting}
          </p>
        )}
      </section>
      <section>
        <h2>{t.without}</h2>
        <p>{t.invite}</p>
        <div className="start-page__without">
          {organisedCollections.map((collection) => {
            const items = withoutOrganiser[collection];
            return (
              <section key={collection} className="pt-dash__card">
                <h3>
                  {t.lists[collection]} <small>{items.length}</small>
                </h3>
                {items.length > 0 ? (
                  <ul>
                    {items.map(({ id, name }) => (
                      <li key={id}>
                        <Link
                          href={`${adminRoute}/collections/${collection}/${id}`}
                          prefetch={false}
                        >
                          {name || t.unnamed}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>{t.allHaveOne}</p>
                )}
              </section>
            );
          })}
        </div>
      </section>
    </>
  );
}
