import test from "node:test";
import assert from "node:assert/strict";
import { analyzeJobDescription, extractResumeProfile, rankCandidates, scoreCandidate } from "./screening";

test("extractResumeProfile detects common skills and education", () => {
  const profile = extractResumeProfile(`
    Jane Doe
    Senior Software Engineer
    React, TypeScript, Python, FastAPI, PostgreSQL
    Bachelor of Science in Computer Science
  `);

  assert.ok(profile.skills.includes("React"));
  assert.ok(profile.skills.includes("TypeScript"));
  assert.ok(profile.skills.includes("FastAPI"));
  assert.ok(profile.education.some((entry) => entry.toLowerCase().includes("bachelor")));
});

test("analyzeJobDescription labels required and preferred skills", () => {
  const analysis = analyzeJobDescription(`
    We are hiring a full-stack engineer. Required skills include React, TypeScript, and Python.
    Preferred skills include LangGraph and OpenAI integrations.
  `);

  assert.ok(analysis.requiredSkills.includes("React"));
  assert.ok(analysis.preferredSkills.includes("LangGraph"));
  assert.ok(analysis.idealCandidateProfile.length > 0);
});

test("scoreCandidate produces a sensible compatibility score", () => {
  const result = scoreCandidate(
    "React TypeScript Python FastAPI PostgreSQL",
    "Required skills include React, TypeScript, and Python. Preferred skills include OpenAI and LangGraph."
  );

  assert.ok(result.compatibilityScore >= 70);
  assert.ok(result.matchedSkills.includes("React"));
  assert.ok(result.missingSkills.includes("OpenAI") === false);
});

test("rankCandidates orders applicants and explains their scores", () => {
  const ranked = rankCandidates(
    [
      { id: "a", name: "Ava", resumeText: "React TypeScript Python FastAPI PostgreSQL Bachelor of Science" },
      { id: "b", name: "Ben", resumeText: "JavaScript HTML CSS" },
    ],
    "Required skills include React, TypeScript, and Python. Preferred skills include OpenAI and LangGraph."
  );

  assert.equal(ranked[0].name, "Ava");
  assert.ok(ranked[0].reasons.length > 0);
  assert.ok(ranked[0].score >= ranked[1].score);
});
