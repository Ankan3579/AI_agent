"use client";

import { useState } from "react";
import { type RankedCandidate } from "@/lib/agents/screening";

export default function AgentsPage() {
  const [jobDescription, setJobDescription] = useState(
    "We are hiring a full-stack engineer with experience in React, TypeScript, Python, and FastAPI. Preferred skills include PostgreSQL, LangGraph, and OpenAI integrations."
  );
  const [resumeText, setResumeText] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [result, setResult] = useState<unknown>(null);
  const [jobResult, setJobResult] = useState<unknown>(null);
  const [rankedCandidates, setRankedCandidates] = useState<RankedCandidate[]>([]);
  const [comparisonId, setComparisonId] = useState<string | null>(null);
  const [applicantText, setApplicantText] = useState(
    "Ava: React TypeScript Python FastAPI PostgreSQL Bachelor of Science in Computer Science\n---\nBen: JavaScript HTML CSS"
  );
  const [companyName, setCompanyName] = useState("Your Company");
  const [candidateName, setCandidateName] = useState("Ava");
  const [candidateEmail, setCandidateEmail] = useState("ava@example.com");
  const [candidatePosition, setCandidatePosition] = useState("Frontend Developer");
  const [emailTone, setEmailTone] = useState("warm");
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewTime, setInterviewTime] = useState("");
  const [interviewMode, setInterviewMode] = useState("Video call");
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailResult, setEmailResult] = useState<string | null>(null);
  const [rankingLoading, setRankingLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("jobDescription", jobDescription);
    if (resumeFile) {
      formData.append("resume", resumeFile);
    }
    if (resumeText.trim()) {
      formData.append("resumeText", resumeText);
    }

    try {
      const screeningResponse = await fetch("/api/agents/screen", {
        method: "POST",
        body: formData,
      });
      const screeningData = await screeningResponse.json();

      if (!screeningResponse.ok) {
        throw new Error(screeningData.error ?? "Unable to complete screening.");
      }

      const jobResponse = await fetch("/api/agents/job-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription }),
      });
      const jobData = await jobResponse.json();

      if (!jobResponse.ok) {
        throw new Error(jobData.error ?? "Unable to analyze the job description.");
      }

      setResult(screeningData);
      setJobResult(jobData);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRankingSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRankingLoading(true);
    setError(null);

    try {
      const applicants = applicantText
        .split(/\n\s*---\s*\n/)
        .map((block) => block.trim())
        .filter(Boolean)
        .map((block, index) => {
          const nameMatch = block.match(/^(?:Name|Candidate)\s*:\s*(.+)$/im);
          const fallbackName = block.split(/\n/)[0]?.match(/^([^:]+):/);
          const name = nameMatch?.[1]?.trim() || fallbackName?.[1]?.trim() || `Candidate ${index + 1}`;
          const resumeText = block
            .replace(/^(?:Name|Candidate)\s*:\s*(.+)$/im, "")
            .replace(/^([^:]+):\s*/m, "")
            .trim();

          return {
            id: `candidate-${index + 1}`,
            name,
            resumeText,
          };
        });

      if (applicants.length === 0) {
        throw new Error("Add at least one applicant to rank.");
      }

      const rankingResponse = await fetch("/api/agents/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription, candidates: applicants }),
      });
      const rankingData = await rankingResponse.json();

      if (!rankingResponse.ok) {
        throw new Error(rankingData.error ?? "Unable to rank applicants.");
      }

      setRankedCandidates(rankingData.comparison?.rankedResults ?? []);
      setComparisonId(rankingData.comparison?.id ?? null);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Something went wrong.");
    } finally {
      setRankingLoading(false);
    }
  }

  async function handleEmailSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailLoading(true);
    setEmailResult(null);
    setError(null);

    try {
      const emailResponse = await fetch("/api/agents/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          candidateEmail,
          candidateName,
          position: candidatePosition,
          tone: emailTone,
          interviewDate,
          interviewTime,
          interviewMode,
          additionalNotes,
        }),
      });
      const emailData = await emailResponse.json();

      if (!emailResponse.ok) {
        throw new Error(emailData.error ?? "Unable to send interview email.");
      }

      setEmailResult(emailData.message ?? "Interview email sent successfully.");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Something went wrong.");
    } finally {
      setEmailLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <div className="space-y-4">
          <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">AI Hiring Agents</p>
          <h1 className="text-4xl font-semibold">Resume Screening, Job Analysis, and Candidate Ranking Agents</h1>
          <p className="max-w-3xl text-lg text-slate-300">
            Upload a resume or paste resume text, then review an AI-generated compatibility score, compare applicants, and see why each candidate received their ranking.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-6 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl shadow-black/20 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-200">Job description</span>
              <textarea
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                rows={10}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none ring-0"
                placeholder="Paste the job description here"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-200">Resume text</span>
              <textarea
                value={resumeText}
                onChange={(event) => setResumeText(event.target.value)}
                rows={8}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none ring-0"
                placeholder="Paste resume text or upload a PDF/DOCX file"
              />
            </label>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-5">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-200">Upload resume file</span>
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={(event) => setResumeFile(event.target.files?.[0] ?? null)}
                className="block w-full rounded-2xl border border-dashed border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-200"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="rounded-2xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-600"
            >
              {loading ? "Analyzing..." : "Run screening"}
            </button>

            {error ? <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p> : null}
          </div>
        </form>

        <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl shadow-black/20">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-amber-300">Candidate ranking agent</p>
              <h2 className="text-2xl font-semibold">Compare all applicants</h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Paste one applicant per block and separate entries with --- to rank them by fit, experience, and qualifications.
              </p>
            </div>
            <form onSubmit={handleRankingSubmit} className="flex flex-col gap-3 lg:min-w-[280px]">
              <button
                type="submit"
                disabled={rankingLoading}
                className="rounded-2xl bg-amber-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-slate-600"
              >
                {rankingLoading ? "Ranking..." : "Rank applicants"}
              </button>
            </form>
          </div>

          <textarea
            value={applicantText}
            onChange={(event) => setApplicantText(event.target.value)}
            rows={10}
            className="mt-6 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none ring-0"
            placeholder="Name: Ava\nReact TypeScript Python FastAPI PostgreSQL\n---\nName: Ben\nJavaScript HTML CSS"
          />

          {rankedCandidates.length > 0 ? (
            <div className="mt-6 space-y-4">
              {comparisonId ? (
                <p className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-sm text-cyan-200">
                  Saved comparison ID: {comparisonId}
                </p>
              ) : null}
              {rankedCandidates.map((candidate, index) => (
                <div key={candidate.id} className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold text-slate-100">{index + 1}. {candidate.name}</p>
                      <p className="text-sm text-slate-400">Score: {candidate.score}%</p>
                    </div>
                    <div className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-sm text-emerald-200">
                      {candidate.recommendation}
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-300">{candidate.summary}</p>
                  <ul className="mt-3 space-y-2 text-sm text-slate-300">
                    {candidate.reasons.map((reason) => (
                      <li key={reason} className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl shadow-black/20">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Interview email agent</p>
              <h2 className="text-2xl font-semibold">Send interview invitation</h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Use Groq AI to generate a professional interview invitation and send it directly to a candidate.
              </p>
            </div>
          </div>

          <form onSubmit={handleEmailSubmit} className="mt-6 grid gap-4 lg:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-200">Candidate name</span>
              <input
                value={candidateName}
                onChange={(event) => setCandidateName(event.target.value)}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none"
                placeholder="Ava"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-200">Candidate email</span>
              <input
                value={candidateEmail}
                onChange={(event) => setCandidateEmail(event.target.value)}
                type="email"
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none"
                placeholder="ava@example.com"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-200">Position</span>
              <input
                value={candidatePosition}
                onChange={(event) => setCandidatePosition(event.target.value)}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none"
                placeholder="Frontend Developer"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-200">Email tone</span>
              <select
                value={emailTone}
                onChange={(event) => setEmailTone(event.target.value)}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none"
              >
                <option value="warm">Warm</option>
                <option value="formal">Formal</option>
                <option value="concise">Concise</option>
              </select>
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-200">Interview date</span>
              <input
                value={interviewDate}
                onChange={(event) => setInterviewDate(event.target.value)}
                type="date"
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-200">Interview time</span>
              <input
                value={interviewTime}
                onChange={(event) => setInterviewTime(event.target.value)}
                type="time"
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none"
              />
            </label>

            <label className="block space-y-2 lg:col-span-2">
              <span className="text-sm font-medium text-slate-200">Interview mode</span>
              <input
                value={interviewMode}
                onChange={(event) => setInterviewMode(event.target.value)}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none"
                placeholder="Video call"
              />
            </label>

            <label className="block space-y-2 lg:col-span-2">
              <span className="text-sm font-medium text-slate-200">Additional notes</span>
              <textarea
                value={additionalNotes}
                onChange={(event) => setAdditionalNotes(event.target.value)}
                rows={4}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none"
                placeholder="Zoom link, interview prep instructions, or special notes"
              />
            </label>

            <button
              type="submit"
              disabled={emailLoading}
              className="rounded-2xl bg-fuchsia-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-fuchsia-400 disabled:cursor-not-allowed disabled:bg-slate-600 lg:col-span-2"
            >
              {emailLoading ? "Sending email..." : "Send interview email"}
            </button>

            {emailResult ? (
              <p className="lg:col-span-2 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-sm text-cyan-200">
                {emailResult}
              </p>
            ) : null}
          </form>
        </section>

        {result && jobResult ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl shadow-black/20">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.3em] text-emerald-300">Resume screening agent</p>
                  <h2 className="text-2xl font-semibold">Compatibility score</h2>
                </div>
                <div className="rounded-full border border-emerald-400/40 bg-emerald-500/10 px-4 py-2 text-lg font-semibold text-emerald-300">
                  {(result as { compatibilityScore: number }).compatibilityScore}%
                </div>
              </div>

              <div className="mt-6 space-y-4 text-sm text-slate-300">
                <p>{(result as { summary: string }).summary}</p>
                <p className="font-medium text-slate-100">{(result as { recommendation: string }).recommendation}</p>
                <div>
                  <h3 className="mb-2 text-sm font-semibold uppercase tracking-[0.25em] text-slate-400">Matched skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {(result as { matchedSkills: string[] }).matchedSkills.map((skill) => (
                      <span key={skill} className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-cyan-200">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="mb-2 text-sm font-semibold uppercase tracking-[0.25em] text-slate-400">Missing skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {(result as { missingSkills: string[] }).missingSkills.length > 0 ? (
                      (result as { missingSkills: string[] }).missingSkills.map((skill) => (
                        <span key={skill} className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-amber-200">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400">No critical gaps were detected.</span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl shadow-black/20">
              <p className="text-sm uppercase tracking-[0.3em] text-fuchsia-300">Job description analysis agent</p>
              <h2 className="mt-2 text-2xl font-semibold">Ideal candidate profile</h2>
              <div className="mt-6 space-y-4 text-sm text-slate-300">
                <p>{(jobResult as { job: { summary: string } }).job.summary}</p>
                <ul className="space-y-3">
                  {(jobResult as { job: { idealCandidateProfile: string[] } }).job.idealCandidateProfile.map((item) => (
                    <li key={item} className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}
