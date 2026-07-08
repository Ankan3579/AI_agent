import { NextResponse } from "next/server";
import { analyzeJobDescription } from "@/lib/agents/screening";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription : "";

    if (!jobDescription.trim()) {
      return NextResponse.json({ error: "Job description is required." }, { status: 400 });
    }

    return NextResponse.json({
      job: analyzeJobDescription(jobDescription),
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
