const skillCatalog = [
  { label: "React", patterns: ["react", "react.js", "reactjs"] },
  { label: "Next.js", patterns: ["next.js", "nextjs"] },
  { label: "TypeScript", patterns: ["typescript", "ts"] },
  { label: "JavaScript", patterns: ["javascript", "js"] },
  { label: "Tailwind CSS", patterns: ["tailwind", "tailwind css"] },
  { label: "Python", patterns: ["python", "py"] },
  { label: "FastAPI", patterns: ["fastapi"] },
  { label: "Node.js", patterns: ["node.js", "node", "express"] },
  { label: "PostgreSQL", patterns: ["postgresql", "postgres", "sql"] },
  { label: "Prisma", patterns: ["prisma"] },
  { label: "REST APIs", patterns: ["rest api", "restapis", "apis", "api development"] },
  { label: "OpenAI", patterns: ["openai", "gpt", "llm"] },
  { label: "LangGraph", patterns: ["langgraph"] },
  { label: "CrewAI", patterns: ["crewai"] },
  { label: "JWT", patterns: ["jwt", "json web token"] },
  { label: "Docker", patterns: ["docker"] },
  { label: "AWS", patterns: ["aws"] },
  { label: "Git", patterns: ["git", "github"] },
  { label: "CI/CD", patterns: ["ci/cd", "continuous integration", "continuous deployment"] },
  { label: "Testing", patterns: ["jest", "vitest", "testing", "unit tests"] },
] as const;

function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9.+/#\s]/g, " ");
}

function collectSkillMatches(text: string) {
  const normalized = normalizeText(text);
  const matches = new Set<string>();

  for (const skill of skillCatalog) {
    const matched = skill.patterns.some((pattern) => normalized.includes(pattern));
    if (matched) {
      matches.add(skill.label);
    }
  }

  return Array.from(matches);
}

function collectEducation(text: string) {
  const lines = text
    .split(/\n|\r/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.filter((line) => /bachelor|master|phd|degree|university|college|school|education/i.test(line));
}

function collectExperience(text: string) {
  const lines = text
    .split(/\n|\r/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.filter((line) => /years?|yrs?|developer|engineer|analyst|manager|designer|intern|consultant|experience/i.test(line));
}

export type ResumeProfile = {
  skills: string[];
  education: string[];
  experience: string[];
};

export type JobAnalysis = {
  requiredSkills: string[];
  preferredSkills: string[];
  idealCandidateProfile: string[];
  summary: string;
};

export type ScreeningResult = {
  compatibilityScore: number;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  recommendation: string;
  resume: ResumeProfile;
  job: JobAnalysis;
};

export type RankedCandidate = {
  id: string;
  name: string;
  score: number;
  summary: string;
  reasons: string[];
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  recommendation: string;
  resume: ResumeProfile;
};

export function extractResumeProfile(resumeText: string): ResumeProfile {
  const skills = collectSkillMatches(resumeText);
  const education = collectEducation(resumeText).slice(0, 5);
  const experience = collectExperience(resumeText).slice(0, 5);

  return {
    skills,
    education,
    experience: experience.length > 0 ? experience : ["No explicit experience bullets were detected in the resume text."],
  };
}

export function analyzeJobDescription(jobDescription: string): JobAnalysis {
  const sentences = jobDescription
    .split(/[.!?\n]/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const requiredSkills = new Set<string>();
  const preferredSkills = new Set<string>();

  for (const sentence of sentences) {
    const normalized = normalizeText(sentence);
    const sentenceSkills = collectSkillMatches(sentence);
    const isPreferred = /preferred|nice to have|bonus|plus|optional/i.test(normalized);

    if (sentenceSkills.length > 0) {
      if (isPreferred) {
        sentenceSkills.forEach((skill) => preferredSkills.add(skill));
      } else {
        sentenceSkills.forEach((skill) => requiredSkills.add(skill));
      }
    }
  }

  const required = Array.from(requiredSkills);
  const preferred = Array.from(preferredSkills);

  const idealCandidateProfile = [
    ...(required.length > 0
      ? [`Strong experience in ${required.slice(0, 4).join(", ")}.`]
      : ["A strong foundation in core product and engineering skills."]),
    ...(preferred.length > 0
      ? [`Additional familiarity with ${preferred.slice(0, 3).join(", ")}.`]
      : ["A collaborative mindset and ownership over delivery."]),
    "Ability to translate requirements into reliable, production-ready solutions.",
  ];

  return {
    requiredSkills: required,
    preferredSkills: preferred,
    idealCandidateProfile,
    summary: `The role appears to prioritize ${required.length > 0 ? required.slice(0, 4).join(", ") : "core technical execution"} with ${preferred.length > 0 ? `additional interest in ${preferred.slice(0, 3).join(", ")}` : "strong collaboration"}.`,
  };
}

export function scoreCandidate(resumeText: string, jobDescription: string): ScreeningResult {
  const resume = extractResumeProfile(resumeText);
  const job = analyzeJobDescription(jobDescription);
  const resumeSkillSet = new Set(resume.skills);
  const matchedRequired = job.requiredSkills.filter((skill) => resumeSkillSet.has(skill));
  const matchedPreferred = job.preferredSkills.filter((skill) => resumeSkillSet.has(skill));
  const missingRequired = job.requiredSkills.filter((skill) => !resumeSkillSet.has(skill));

  const requiredRatio = job.requiredSkills.length > 0 ? matchedRequired.length / job.requiredSkills.length : 0;
  const preferredRatio = job.preferredSkills.length > 0 ? matchedPreferred.length / job.preferredSkills.length : 0;
  const score = Math.min(100, Math.round(requiredRatio * 70 + preferredRatio * 30));

  const recommendation =
    score >= 80 ? "Strong fit for the role." : score >= 60 ? "Good match with a few gaps to address." : "Needs a stronger alignment with the role requirements.";

  return {
    compatibilityScore: score,
    summary: `The candidate matches ${matchedRequired.length} of ${job.requiredSkills.length} required skills and ${matchedPreferred.length} of ${job.preferredSkills.length} preferred skills.`,
    matchedSkills: [...matchedRequired, ...matchedPreferred],
    missingSkills: missingRequired,
    strengths: matchedRequired.length > 0 ? matchedRequired : ["No direct overlap with the required skill list."],
    recommendation,
    resume,
    job,
  };
}

export function rankCandidates(
  applicants: Array<{ id: string; name: string; resumeText: string }>,
  jobDescription: string
): RankedCandidate[] {
  return applicants
    .map((applicant) => {
      const screening = scoreCandidate(applicant.resumeText, jobDescription);
      const reasons = [
        screening.matchedSkills.length > 0
          ? `Matched ${screening.matchedSkills.slice(0, 3).join(", ")}.`
          : "No direct skill overlap was detected.",
        screening.missingSkills.length > 0
          ? `Missing ${screening.missingSkills.slice(0, 2).join(", ")}.`
          : "No critical skill gaps were found.",
        screening.resume.education.length > 0
          ? `Education signal: ${screening.resume.education[0]}.`
          : "No education details were detected.",
        screening.resume.experience.length > 0
          ? `Experience signal: ${screening.resume.experience[0]}.`
          : "No experience details were detected.",
      ];

      return {
        id: applicant.id,
        name: applicant.name,
        score: screening.compatibilityScore,
        summary: screening.summary,
        reasons,
        matchedSkills: screening.matchedSkills,
        missingSkills: screening.missingSkills,
        strengths: screening.strengths,
        recommendation: screening.recommendation,
        resume: screening.resume,
      };
    })
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name));
}
