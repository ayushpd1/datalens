import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ ok: true, message: "Mock auth mode enabled." });
}

export async function POST() {
  return NextResponse.json({ ok: true, message: "Mock auth mode enabled." });
}
