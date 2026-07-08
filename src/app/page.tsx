import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 py-16 text-slate-100">
      <div className="max-w-3xl rounded-3xl border border-slate-800 bg-slate-900/70 p-8 shadow-2xl shadow-black/20">
        <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">AI hiring platform</p>
        <h1 className="mt-4 text-4xl font-semibold">Resume screening and job analysis agents are ready.</h1>
        <p className="mt-4 text-lg text-slate-300">
          Upload a resume, paste a job description, and the app will extract key skills, evaluate compatibility, and build an ideal candidate profile.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/agents" className="rounded-2xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400">
            Open agent workspace
          </Link>
        </div>
      </div>
    </main>
  );
}
