import { NextResponse } from "next/server";
import { runIntervention, type InterveneRequest } from "@/lib/ai/intervention";

export async function POST(request: Request) {
  const body = (await request.json()) as InterveneRequest;
  const result = await runIntervention(body);
  return NextResponse.json(result);
}
