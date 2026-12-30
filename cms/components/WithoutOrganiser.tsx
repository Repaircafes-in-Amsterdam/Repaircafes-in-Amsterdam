import type { DashboardWidgetServerProps } from "payload-theme";
import { isManager } from "../access";
import type { CollectionWithPages } from "../pagePaths";
import type { Cafe, Festival } from "../payload-types";
import isActive from "../utils/isActive";
import { getToday } from "../utils/today";

type Item = Pick<Cafe | Festival, "id" | "name" | "organisers">;

/** On the start page of community managers, so they know who to invite. */
export default async function WithoutOrganiser({
  i18n,
  payload,
  user,
}: DashboardWidgetServerProps) {
  if (!isManager(user)) return null;
  const translate = (nl: string, en: string) =>
    i18n.language === "nl" ? nl : en;

  const today = getToday();
  const options = {
    depth: 0,
    draft: true,
    pagination: false,
    sort: "name",
  } as const;
  const [cafes, festivals] = await Promise.all([
    payload.find({
      ...options,
      collection: "cafes",
      select: { name: true, organisers: true, endDate: true },
    }),
    payload.find({
      ...options,
      collection: "festivals",
      select: { name: true, organisers: true },
      where: { "dates.date": { greater_than_equal: today.toString() } },
    }),
  ]);

  const isWithout = ({ organisers }: Item) => !organisers?.docs?.length;
  const lists: {
    collection: CollectionWithPages;
    label: string;
    items: Item[];
  }[] = [
    {
      collection: "cafes",
      label: "Repair Cafés",
      // Also the ones that still have to start, but not the ones that stopped
      items: cafes.docs.filter(
        (cafe) => isWithout(cafe) && isActive({ endDate: cafe.endDate }, today),
      ),
    },
    {
      collection: "festivals",
      label: translate("Komende festivals", "Upcoming festivals"),
      items: festivals.docs.filter(isWithout),
    },
  ];

  return (
    <section className="without-organiser">
      <h2>{translate("Nog zonder organisator", "Without an organiser")}</h2>
      <p>
        {translate(
          "Open er een om de organisator uit te nodigen.",
          "Open one to invite its organiser.",
        )}
      </p>
      {lists.map(({ collection, label, items }) => (
        <details key={collection}>
          <summary>
            {label} ({items.length})
          </summary>
          <ul>
            {items.map(({ id, name }) => (
              <li key={id}>
                <a
                  href={`${payload.config.routes.admin}/collections/${collection}/${id}`}
                >
                  {name || `ID ${id}`}
                </a>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}
