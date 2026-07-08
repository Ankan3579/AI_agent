import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { rankCandidates } from "@/lib/agents/screening";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const jobDescription = typeof body?.jobDescription === "string" ? body.jobDescription : "";
    const candidates: unknown[] = Array.isArray(body?.candidates) ? body.candidates : [];

    if (!jobDescription.trim()) {
      return NextResponse.json({ error: "Job description is required." }, { status: 400 });
    }

    if (candidates.length === 0) {
      return NextResponse.json({ error: "At least one participant is required." }, { status: 400 });
    }

    const normalizedParticipants = candidates
      .filter((candidate): candidate is Record<string, unknown> => Boolean(candidate) && typeof candidate === "object")
      .map((candidate, index: number) => ({
        id: typeof candidate.id === "string" ? candidate.id : `participant-${index + 1}`,
        name: typeof candidate.name === "string" ? candidate.name : `Participant ${index + 1}`,
        email: typeof candidate.email === "string" ? candidate.email : null,
        resumeText: typeof candidate.resumeText === "string" ? candidate.resumeText : "",
      }))
      .filter((participant) => participant.resumeText.trim().length > 0);

    if (normalizedParticipants.length === 0) {
      return NextResponse.json({ error: "At least one participant with resume text is required." }, { status: 400 });
    }

    const rankedResults = rankCandidates(normalizedParticipants, jobDescription);
    const comparisonId = randomUUID();
    const now = new Date().toISOString();

    const client = await pool.connect();
    try {
      const result = await client.query(
        `INSERT INTO "ResumeComparison" ("id", "jobDescription", "participants", "rankedResults", "updatedAt") VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [comparisonId, jobDescription, JSON.stringify(normalizedParticipants), JSON.stringify(rankedResults), now]
      );

      return NextResponse.json({ comparison: result.rows[0] });
    } finally {
      client.release();
    }
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
