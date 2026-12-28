import { NextRequest, NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { LOCALES } from "@/app/constants";
import { getCafes } from "@/app/data/cafes";
import { cafesToCsv } from "@/app/utils/cafesToCsv";
import getOpeningTimesText from "@/app/utils/getOpeningTimesText";

async function getCsvCafes(locale: string) {
  const t = await getTranslations({ locale, namespace: "openingDays" });
  const cafes = await getCafes(locale);
  return cafes.map((cafe) => ({
    ...cafe,
    open: getOpeningTimesText(cafe, t, locale),
  }));
}

export async function GET(request: NextRequest) {
  const cafes = Object.fromEntries(
    await Promise.all(
      LOCALES.map(async (locale) => [locale, await getCsvCafes(locale)]),
    ),
  );
  const csv = cafesToCsv(cafes, request.nextUrl.searchParams.get("lang"));
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cafes.csv"',
    },
  });
}
