import { NextResponse } from "next/server";
import { scoreCandidate } from "@/lib/agents/screening";
import mammoth from "mammoth";
import pdfParse from "pdf-parse";

export const runtime = "nodejs";

async function parseResumeText(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf")) {
    const parsed = await pdfParse(bytes);
    return parsed.text;
  }

  if (name.endsWith(".docx")) {
    const { value } = await mammoth.extractRawText({ buffer: bytes });
    return value;
  }

  return bytes.toString("utf-8");
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const resumeFile = formData.get("resume") as File | null;
    const resumeText = formData.get("resumeText") as string | null;
    const jobDescription = formData.get("jobDescription") as string | null;

    if (!resumeFile && !resumeText) {
      return NextResponse.json({ error: "Resume is required." }, { status: 400 });
    }

    if (!jobDescription?.trim()) {
      return NextResponse.json({ error: "Job description is required." }, { status: 400 });
    }

    const extractedResumeText = resumeFile ? await parseResumeText(resumeFile) : resumeText ?? "";
    const result = scoreCandidate(extractedResumeText, jobDescription);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
