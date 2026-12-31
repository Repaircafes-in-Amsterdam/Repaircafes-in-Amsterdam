"use client";

import { Suspense, use } from "react";
import { browser } from "react-dom";
import type { Stats } from "./types";
import PieChartCard from "./PieChartCard";
import DistrictChart from "./DistrictChart";

type StatsChartsProps = {
  stats: Stats;
  locale: string;
  titles: {
    frequency: string;
    day: string;
    dayType: string;
    outsideOfficeHours: string;
    district: string;
  };
  outsideOfficeHoursNote: string;
};

function LoadingCard() {
  return (
    <div className="border-blue bg-blue-250 h-96 animate-pulse border-2" />
  );
}

// Recharts measures its container, so the charts are only rendered in the browser.
export default function StatsCharts(props: StatsChartsProps) {
  return (
    <Suspense fallback={<LoadingCards />}>
      <BrowserStatsCharts {...props} />
    </Suspense>
  );
}

function LoadingCards() {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <LoadingCard />
      <LoadingCard />
      <LoadingCard />
      <LoadingCard />
      <div className="lg:col-span-2">
        <LoadingCard />
      </div>
    </div>
  );
}

function BrowserStatsCharts({
  stats,
  locale,
  titles,
  outsideOfficeHoursNote,
}: StatsChartsProps) {
  use(browser("Recharts measures the size of its container."));

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <PieChartCard
        title={titles.frequency}
        buckets={stats.frequencyBuckets}
        locale={locale}
      />
      <PieChartCard
        title={titles.day}
        buckets={stats.dayBuckets}
        locale={locale}
      />
      <PieChartCard
        title={titles.dayType}
        buckets={stats.dayTypeBuckets}
        locale={locale}
      />
      <PieChartCard
        title={titles.outsideOfficeHours}
        buckets={stats.outsideOfficeHoursBuckets}
        note={outsideOfficeHoursNote}
        locale={locale}
      />
      <DistrictChart
        title={titles.district}
        buckets={stats.districtBuckets}
        locale={locale}
      />
    </div>
  );
}
