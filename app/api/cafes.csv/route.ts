import { NextRequest, NextResponse } from "next/server";
import getApiCafes from "@/app/utils/getApiCafes";
import { cafesToCsv } from "@/app/utils/cafesToCsv";

export async function GET(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang");
  const csv = cafesToCsv(await getApiCafes(), { lang });
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cafes.csv"',
    },
  });
}
