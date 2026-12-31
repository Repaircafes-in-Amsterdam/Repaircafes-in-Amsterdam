import { getCafes } from "@/app/data/cafes";
import BasePage from "@/app/components/BasePage";
import { Metadata } from "next";
import getAlternates from "@/app/utils/getAlternates";
import { getTranslations } from "next-intl/server";
import getEvents from "@/app/actions/getEvents";
import type { BucketCount } from "../../utils/stats/countBuckets";
import countBuckets, {
  countDynamicBuckets,
} from "../../utils/stats/countBuckets";
import { FREQUENCY_BUCKET_IDS } from "../../utils/stats/classifyFrequency";
import { DAY_BUCKET_IDS } from "../../utils/stats/classifyDay";
import { DAY_TYPE_BUCKET_IDS } from "../../utils/stats/classifyDayType";
import { OUTSIDE_OFFICE_HOURS_BUCKET_IDS } from "../../utils/stats/classifyOutsideOfficeHours";
import { getCafesStats } from "../../utils/stats/getCafeStats";
import getEventStats from "../../utils/stats/getEventStats";
import StatsCharts from "./StatsCharts";
import type { LabeledBucket, Stats } from "./types";
import GroupCard from "./GroupCard";
import StatCard from "./StatCard";

// Cafés can start or stop on a date, so make this page again every hour
export const revalidate = 3600;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;

  const { locale } = params;

  const t = await getTranslations({
    locale,
    namespace: "stats.metadata",
  });

  return {
    title: t("title"),
    alternates: getAlternates(locale, "stats"),
  };
}

export default async function Page(props: {
  params: Promise<{ locale: string }>;
}) {
  const params = await props.params;

  const { locale } = params;
  const t = await getTranslations({ locale, namespace: "stats" });

  const periodMonths = 12;
  const periodDays = 365;
  const events = await getEvents({
    numMonths: periodMonths,
    locale,
  });
  const { numHours, numDaysWithEvents, maxCafesPerDay } = getEventStats(events);
  const cafes = await getCafes(locale);
  const cafeStats = getCafesStats(cafes);
  const createBuckets = (
    buckets: BucketCount<string>[],
    getLabel: (id: string) => string,
  ): LabeledBucket[] =>
    buckets.map(({ id, value }) => ({
      id,
      label: getLabel(id),
      value,
    }));
  const stats: Stats = {
    numRepairCafes: cafes.length,
    periodMonths,
    periodDays,
    numEvents: events.length,
    frequencyBuckets: createBuckets(
      countBuckets(cafeStats, FREQUENCY_BUCKET_IDS, (cafe) => cafe.frequency),
      (id) => t(`frequencyBuckets.${id}`),
    ),
    dayBuckets: createBuckets(
      countBuckets(cafeStats, DAY_BUCKET_IDS, (cafe) => cafe.day),
      (id) => t(`dayBuckets.${id}`),
    ),
    dayTypeBuckets: createBuckets(
      countBuckets(cafeStats, DAY_TYPE_BUCKET_IDS, (cafe) => cafe.dayType),
      (id) => t(`dayTypeBuckets.${id}`),
    ),
    outsideOfficeHoursBuckets: createBuckets(
      countBuckets(
        cafeStats,
        OUTSIDE_OFFICE_HOURS_BUCKET_IDS,
        (cafe) => cafe.outsideOfficeHours,
      ),
      (id) => t(`outsideOfficeHoursBuckets.${id}`),
    ),
    districtBuckets: createBuckets(
      countDynamicBuckets(cafeStats, (cafe) => cafe.district),
      (id) => id,
    ),
  };
  const dailyCoverage = numDaysWithEvents / periodDays;

  const decimalFormatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  });
  const numEventsPerMonth = stats.numEvents / periodMonths;
  const numEventsPerDay = stats.numEvents / periodDays;

  return (
    <BasePage title={t("title")}>
      <div className="text-blue space-y-3 px-3 pb-6">
        <section className="space-y-3">
          <StatCard
            value={stats.numRepairCafes.toLocaleString(locale)}
            description={t("rcs", { numRepairCafes: stats.numRepairCafes })}
          />
          <GroupCard title={t("period", { periodMonths })}>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                value={stats.numEvents.toLocaleString(locale)}
                description={t("events", { numEvents: stats.numEvents })}
              />
              <StatCard
                value={`±${decimalFormatter.format(numEventsPerMonth)}`}
                description={t("eventsPerMonth", { numEventsPerMonth })}
              />
              <StatCard
                value={`±${decimalFormatter.format(numEventsPerDay)}`}
                description={t("eventsPerDay", { numEventsPerDay })}
              />
              <StatCard
                value={dailyCoverage.toLocaleString(locale, {
                  style: "percent",
                })}
                description={t("dailyCoverage", { numDaysWithEvents })}
              />
              <StatCard
                value={maxCafesPerDay.toLocaleString(locale)}
                description={t("maxCafesPerDay", { maxCafesPerDay })}
              />
              <StatCard
                value={Math.round(numHours).toLocaleString(locale)}
                description={t("hours", {
                  average: decimalFormatter.format(
                    events.length === 0 ? 0 : numHours / events.length,
                  ),
                })}
              />
            </div>
          </GroupCard>
        </section>

        <StatsCharts
          stats={stats}
          locale={locale}
          titles={{
            frequency: t("frequencyTitle"),
            day: t("dayTitle"),
            dayType: t("dayTypeTitle"),
            outsideOfficeHours: t("outsideOfficeHoursTitle"),
            district: t("districtTitle"),
          }}
          outsideOfficeHoursNote={t("outsideOfficeHoursNote")}
        />
      </div>
    </BasePage>
  );
}
