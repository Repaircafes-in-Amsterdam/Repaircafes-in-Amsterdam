import { NextResponse } from "next/server";
import getApiCafes from "@/app/utils/getApiCafes";

export async function GET() {
  return NextResponse.json(await getApiCafes());
}
