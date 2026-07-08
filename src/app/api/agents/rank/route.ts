import { NextResponse } from "next/server";
import { rankCandidates } from "@/lib/agents/screening";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription : "";
    const candidates: unknown[] = Array.isArray(body?.candidates) ? body.candidates : [];

    if (!jobDescription.trim()) {
      return NextResponse.json({ error: "Job description is required." }, { status: 400 });
    }

    if (candidates.length === 0) {
      return NextResponse.json({ error: "At least one candidate is required." }, { status: 400 });
    }

    const normalizedCandidates = candidates
      .filter((candidate): candidate is Record<string, unknown> => Boolean(candidate) && typeof candidate === "object")
      .map((candidate, index: number) => ({
        id: typeof candidate.id === "string" ? candidate.id : `candidate-${index + 1}`,
        name: typeof candidate.name === "string" ? candidate.name : `Candidate ${index + 1}`,
        resumeText: typeof candidate.resumeText === "string" ? candidate.resumeText : "",
      }))
      .filter((candidate) => candidate.resumeText.trim().length > 0);

    if (normalizedCandidates.length === 0) {
      return NextResponse.json({ error: "At least one candidate with resume text is required." }, { status: 400 });
    }

    return NextResponse.json({
      rankedCandidates: rankCandidates(normalizedCandidates, jobDescription),
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
