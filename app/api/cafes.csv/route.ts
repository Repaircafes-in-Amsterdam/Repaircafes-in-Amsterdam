import { NextRequest, NextResponse } from "next/server";
import { getCafes } from "@/app/data/cafes";
import toApiCafe from "@/app/utils/toApiCafe";
import { cafesToCsv } from "@/app/utils/cafesToCsv";

export async function GET(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang");
  const csv = cafesToCsv((await getCafes()).map(toApiCafe), { lang });
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cafes.csv"',
    },
  });
}
