import { NextResponse } from "next/server";
import { getCafes } from "@/app/data/cafes";
import toApiCafe from "@/app/utils/toApiCafe";

export async function GET() {
  return NextResponse.json((await getCafes()).map(toApiCafe));
}
