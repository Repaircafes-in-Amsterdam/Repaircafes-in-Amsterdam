import { NextResponse } from "next/server";
import { getCafes } from "@/app/data/cafes";

export async function GET() {
  return NextResponse.json(await getCafes());
}
