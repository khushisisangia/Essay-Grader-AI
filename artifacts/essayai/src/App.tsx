import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Route, Router as WouterRouter, Switch, useLocation, useParams } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useDropzone } from "react-dropzone";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  useGenerateClassInsights,
  useGetDefaultRubric,
  useGetDemoAssignment,
  useGradeEssay,
  type ClassInsight,
  type GradedEssay,
  type GradingResult,
} from "@workspace/api-client-react";

type AssignmentStatus = "Pending" | "Grading" | "Graded";

type Assignment = {
  id: string;
  name: string;
  classSection: string;
  maxMarks: number;
  rubric: string;
  createdAt: string;
  status: AssignmentStatus;
  essays: GradedEssay[];
  classInsight?: ClassInsight;
};

const queryClient = new QueryClient();
const storageKey = "essayai_assignments_v1";
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

function filenameToName(fileName: string) {
  return fileName.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().replace(/\b\w/g, (char) => char.toUpperCase());
}

function loadAssignments() {
  try {
    const stored = localStorage.getItem(storageKey);
    return stored ? (JSON.parse(stored) as Assignment[]) : [];
  } catch {
    return [];
  }
}

function useAssignments() {
  const [assignments, setAssignments] = useState<Assignment[]>(loadAssignments);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(assignments));
  }, [assignments]);

  const updateAssignment = useCallback((id: string, updater: Partial<Assignment> | ((assignment: Assignment) => Assignment)) => {
    setAssignments((current) => current.map((assignment) => {
      if (assignment.id !== id) return assignment;
      return typeof updater === "function" ? updater(assignment) : { ...assignment, ...updater };
    }));
  }, []);

  const upsertAssignment = useCallback((assignment: Assignment) => {
    setAssignments((current) => [assignment, ...current.filter((item) => item.id !== assignment.id)]);
  }, []);

  return { assignments, setAssignments, updateAssignment, upsertAssignment };
}

function scoreValue(essay: GradedEssay) {
  return essay.overrideScore ?? essay.result?.score ?? 0;
}

function scoreTone(score: number) {
  if (score >= 8) return "bg-emerald-100 text-emerald-800 border-emerald-200";
  if (score >= 6) return "bg-amber-100 text-amber-900 border-amber-200";
  return "bg-red-100 text-red-800 border-red-200";
}

function severityTone(severity: string) {
  if (severity === "strength") return "bg-emerald-100 text-emerald-900 border-emerald-200";
  if (severity === "critical") return "bg-red-100 text-red-900 border-red-200";
  return "bg-amber-100 text-amber-900 border-amber-200";
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-900">
      <div className="fixed inset-0 opacity-30" style={{ background: "radial-gradient(circle at top left, #F59E0B55, transparent 30%), radial-gradient(circle at bottom right, #22C55E33, transparent 28%)" }} />
      <div className="relative mx-auto max-w-7xl px-5 py-6">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/10 px-5 py-4 text-white shadow-2xl backdrop-blur">
          <Link href="/" className="group">
            <div className="font-serif text-3xl font-bold tracking-tight">EssayAI</div>
            <div className="text-sm text-amber-100">Grade smarter, teach better</div>
          </Link>
          <nav className="flex flex-wrap gap-3 text-sm">
            <Link className="rounded-full border border-white/15 px-4 py-2 text-white/90 transition hover:bg-white/15" href="/assignment/new">Start New Assignment</Link>
            <Link className="rounded-full border border-amber-300/50 bg-amber-400 px-4 py-2 font-semibold text-slate-950 transition hover:bg-amber-300" href="/demo">Before vs. After Demo</Link>
          </nav>
        </header>
        {children}
      </div>
    </div>
  );
}

function Home() {
  const { assignments, upsertAssignment } = useAssignments();
  const demoQuery = useGetDemoAssignment({ query: { enabled: false } });
  const [, navigate] = useLocation();

  const loadDemo = async () => {
    const demo = await demoQuery.refetch();
    if (demo.data) {
      upsertAssignment({ ...demo.data, status: "Graded" as AssignmentStatus });
      navigate(`/assignment/${demo.data.id}/dashboard`);
    }
  };

  return (
    <Shell>
      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl bg-white p-8 shadow-2xl ring-1 ring-white/40">
          <p className="mb-3 inline-flex rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">Built for CBSE English grading</p>
          <h1 className="font-serif text-5xl font-bold leading-tight text-slate-950">Turn piles of essays into precise feedback and re-teaching plans.</h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600">Upload answer sheets, grade one essay at a time with Claude, review line-level feedback, override marks, and see class patterns before the next lesson.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/assignment/new" className="rounded-xl bg-amber-500 px-5 py-3 font-bold text-slate-950 shadow-lg shadow-amber-500/30 transition hover:-translate-y-0.5 hover:bg-amber-400">Start New Assignment</Link>
            <button onClick={loadDemo} className="rounded-xl border border-slate-200 bg-white px-5 py-3 font-bold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300" disabled={demoQuery.isFetching}>{demoQuery.isFetching ? "Loading demo..." : "Load Demo Data"}</button>
          </div>
        </div>
        <div className="rounded-3xl border border-white/15 bg-white/10 p-6 text-white shadow-2xl backdrop-blur">
          <div className="text-sm uppercase tracking-[0.2em] text-amber-200">Time saved estimate</div>
          <div className="mt-4 font-serif text-6xl font-bold">3 hrs</div>
          <p className="mt-3 text-white/75">Designed to compress a 30–40 hour grading cycle into a focused review session.</p>
          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-white/10 p-4"><div className="text-2xl font-bold">5</div><div className="text-xs text-white/65">demo essays</div></div>
            <div className="rounded-2xl bg-white/10 p-4"><div className="text-2xl font-bold">500ms</div><div className="text-xs text-white/65">AI pacing</div></div>
            <div className="rounded-2xl bg-white/10 p-4"><div className="text-2xl font-bold">CSV</div><div className="text-xs text-white/65">export</div></div>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-serif text-3xl font-bold">Past assignments</h2>
          <span className="text-sm text-slate-500">{assignments.length} saved locally</span>
        </div>
        {assignments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
            <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-3xl bg-amber-100 text-4xl font-serif font-bold text-amber-800">A+</div>
            <h3 className="font-serif text-2xl font-bold">Upload your first assignment</h3>
            <p className="mx-auto mt-2 max-w-xl text-slate-600">Create an assignment, paste your rubric, upload answer sheets, and watch graded cards appear as the AI evaluates each student.</p>
            <Link href="/assignment/new" className="mt-5 inline-flex rounded-xl bg-slate-950 px-5 py-3 font-bold text-white">Create assignment</Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr><th className="p-4">Assignment</th><th className="p-4">Class</th><th className="p-4">Date</th><th className="p-4">Essays</th><th className="p-4">Avg score</th><th className="p-4">Status</th><th className="p-4">Open</th></tr>
              </thead>
              <tbody>
                {assignments.map((assignment) => {
                  const graded = assignment.essays.filter((essay) => essay.result).length;
                  const avg = graded ? (assignment.essays.reduce((sum, essay) => sum + scoreValue(essay), 0) / graded).toFixed(1) : "-";
                  return (
                    <tr key={assignment.id} className="border-t border-slate-100 transition hover:bg-amber-50/60">
                      <td className="p-4 font-semibold">{assignment.name}</td>
                      <td className="p-4">{assignment.classSection}</td>
                      <td className="p-4 text-slate-500">{new Date(assignment.createdAt).toLocaleDateString()}</td>
                      <td className="p-4">{assignment.essays.length}</td>
                      <td className="p-4">{avg}</td>
                      <td className="p-4"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{assignment.status}</span></td>
                      <td className="p-4"><Link className="font-bold text-amber-700" href={assignment.status === "Graded" ? `/assignment/${assignment.id}/dashboard` : `/assignment/${assignment.id}/grading`}>View</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Shell>
  );
}

function NewAssignment() {
  const { upsertAssignment } = useAssignments();
  const defaultRubric = useGetDefaultRubric();
  const [, navigate] = useLocation();
  const [name, setName] = useState("Essay #97 — Persuasive Writing");
  const [classSection, setClassSection] = useState("Class 9A");
  const [maxMarks, setMaxMarks] = useState(10);
  const [rubric, setRubric] = useState("");
  const [essays, setEssays] = useState<GradedEssay[]>([]);

  const onDrop = useCallback(async (files: File[]) => {
    const parsed = await Promise.all(files.map(async (file) => {
      const isText = file.type.startsWith("text/") || file.name.toLowerCase().endsWith(".txt");
      const text = isText ? await file.text() : `Uploaded ${file.name}. Paste or replace this text with the student's answer before grading this PDF/image file.`;
      return {
        studentId: crypto.randomUUID(),
        studentName: filenameToName(file.name),
        fileName: file.name,
        text,
        status: "pending" as const,
        reviewed: false,
      };
    }));
    setEssays((current) => [...current, ...parsed]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: true, accept: { "text/plain": [".txt"], "application/pdf": [".pdf"], "image/*": [".png", ".jpg", ".jpeg", ".webp"] } });

  const start = () => {
    const finalRubric = rubric.trim() || defaultRubric.data?.rubric || "";
    const assignment: Assignment = {
      id: crypto.randomUUID(),
      name: name.trim() || "Untitled Essay Assignment",
      classSection,
      maxMarks,
      rubric: finalRubric,
      createdAt: new Date().toISOString(),
      status: "Pending",
      essays,
    };
    upsertAssignment(assignment);
    navigate(`/assignment/${assignment.id}/grading`);
  };

  return (
    <Shell>
      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-3xl bg-white p-6 shadow-2xl">
          <h1 className="font-serif text-4xl font-bold">New assignment setup</h1>
          <div className="mt-6 space-y-5">
            <label className="block"><span className="text-sm font-bold text-slate-600">Assignment name</span><input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-amber-400" /></label>
            <label className="block"><span className="text-sm font-bold text-slate-600">Class/section</span><select value={classSection} onChange={(event) => setClassSection(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-amber-400">{["Class 9A", "Class 9B", "Class 10A", "Class 10B", "Class 11A"].map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="block"><span className="text-sm font-bold text-slate-600">Max marks</span><input type="number" min="1" value={maxMarks} onChange={(event) => setMaxMarks(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-amber-400" /></label>
            <label className="block"><span className="text-sm font-bold text-slate-600">Rubric</span><textarea value={rubric} onChange={(event) => setRubric(event.target.value)} placeholder={defaultRubric.data?.rubric || "Paste rubric here. If blank, EssayAI uses the default CBSE essay rubric."} rows={8} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-amber-400" /></label>
          </div>
        </div>
        <div className="rounded-3xl bg-white p-6 shadow-2xl">
          <h2 className="font-serif text-3xl font-bold">Upload answer sheets</h2>
          <div {...getRootProps()} className={`mt-5 cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition ${isDragActive ? "border-amber-500 bg-amber-50" : "border-slate-300 bg-slate-50 hover:border-amber-400"}`}>
            <input {...getInputProps()} />
            <div className="font-serif text-2xl font-bold">Drop files here</div>
            <p className="mt-2 text-slate-600">Multiple .txt files work best. PDF and image files are accepted; paste extracted text into the preview before grading.</p>
          </div>
          <div className="mt-5 space-y-3">
            {essays.map((essay, index) => (
              <div key={essay.studentId} className="rounded-2xl border border-slate-200 p-4">
                <div className="mb-2 flex items-center justify-between"><input value={essay.studentName} onChange={(event) => setEssays((current) => current.map((item, i) => i === index ? { ...item, studentName: event.target.value } : item))} className="font-bold outline-none" /><span className="text-xs text-slate-500">{essay.fileName}</span></div>
                <textarea value={essay.text} onChange={(event) => setEssays((current) => current.map((item, i) => i === index ? { ...item, text: event.target.value } : item))} rows={3} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-amber-400" />
              </div>
            ))}
          </div>
          <button disabled={!essays.length} onClick={start} className="mt-6 w-full rounded-xl bg-amber-500 px-5 py-4 font-bold text-slate-950 shadow-lg shadow-amber-500/30 disabled:cursor-not-allowed disabled:opacity-40">Start Grading</button>
        </div>
      </div>
    </Shell>
  );
}

function GradingProgress() {
  const { id } = useParams<{ id: string }>();
  const { assignments, updateAssignment } = useAssignments();
  const assignment = assignments.find((item) => item.id === id);
  const gradeEssay = useGradeEssay();
  const insights = useGenerateClassInsights();
  const [running, setRunning] = useState(false);
  const pauseRef = useRef(false);

  const gradedCount = assignment?.essays.filter((essay) => essay.status === "graded" || essay.status === "reviewed").length ?? 0;
  const progress = assignment?.essays.length ? Math.round((gradedCount / assignment.essays.length) * 100) : 0;

  const runGrading = useCallback(async () => {
    if (!assignment || running) return;
    setRunning(true);
    pauseRef.current = false;
    updateAssignment(assignment.id, { status: "Grading" });

    for (const essay of assignment.essays) {
      const latest = loadAssignments().find((item) => item.id === assignment.id);
      const currentEssay = latest?.essays.find((item) => item.studentId === essay.studentId) ?? essay;
      if (pauseRef.current) break;
      if (currentEssay.status === "graded" || currentEssay.status === "reviewed") continue;
      updateAssignment(assignment.id, (current) => ({ ...current, essays: current.essays.map((item) => item.studentId === essay.studentId ? { ...item, status: "grading" } : item) }));
      try {
        const result = await gradeEssay.mutateAsync({ data: { studentName: currentEssay.studentName, essayText: currentEssay.text, rubric: assignment.rubric, maxMarks: assignment.maxMarks } });
        updateAssignment(assignment.id, (current) => ({ ...current, essays: current.essays.map((item) => item.studentId === essay.studentId ? { ...item, status: "graded", result } : item) }));
      } catch {
        updateAssignment(assignment.id, (current) => ({ ...current, essays: current.essays.map((item) => item.studentId === essay.studentId ? { ...item, status: "failed" } : item) }));
      }
      await wait(500);
    }

    const latest = loadAssignments().find((item) => item.id === assignment.id);
    const conceptScores: Record<string, Record<string, number>> = {};
    latest?.essays.forEach((essay) => {
      if (essay.result?.concept_scores) conceptScores[essay.studentName] = essay.result.concept_scores;
    });
    if (!pauseRef.current && Object.keys(conceptScores).length) {
      try {
        const classInsight = await insights.mutateAsync({ data: { conceptScores } });
        updateAssignment(assignment.id, { classInsight, status: "Graded" });
      } catch {
        updateAssignment(assignment.id, { status: "Graded" });
      }
    }
    setRunning(false);
  }, [assignment, gradeEssay, insights, running, updateAssignment]);

  useEffect(() => {
    if (assignment?.status === "Pending" && assignment.essays.length) void runGrading();
  }, [assignment?.id]);

  if (!assignment) return <Missing />;

  return (
    <Shell>
      <div className="rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><h1 className="font-serif text-4xl font-bold">Grading in progress</h1><p className="mt-2 text-slate-600">Grading essay {Math.min(gradedCount + 1, assignment.essays.length)} of {assignment.essays.length}</p></div>
          <div className="flex gap-3"><button onClick={() => { pauseRef.current = true; setRunning(false); }} className="rounded-xl border border-slate-200 px-4 py-2 font-bold">Pause</button><button onClick={runGrading} className="rounded-xl bg-amber-500 px-4 py-2 font-bold text-slate-950">Resume</button><Link href={`/assignment/${assignment.id}/dashboard`} className="rounded-xl bg-slate-950 px-4 py-2 font-bold text-white">Dashboard</Link></div>
        </div>
        <div className="mt-6 h-4 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-amber-500 transition-all duration-700" style={{ width: `${progress}%` }} /></div>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {assignment.essays.map((essay) => (
            <div key={essay.studentId} className="animate-in fade-in rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3"><div><div className="font-bold">{essay.studentName}</div><div className="text-sm text-slate-500">{essay.fileName}</div></div><span className={`rounded-full border px-3 py-1 text-xs font-bold ${essay.result ? scoreTone(scoreValue(essay)) : "bg-slate-100 text-slate-600"}`}>{essay.result ? `${scoreValue(essay)}/${assignment.maxMarks}` : essay.status === "failed" ? "Failed — retry" : essay.status}</span></div>
              {essay.result && <Link href={`/assignment/${assignment.id}/essay/${essay.studentId}`} className="mt-4 inline-flex font-bold text-amber-700">Review feedback</Link>}
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

function ReviewEssay() {
  const { id, studentId } = useParams<{ id: string; studentId: string }>();
  const { assignments, updateAssignment } = useAssignments();
  const assignment = assignments.find((item) => item.id === id);
  const essay = assignment?.essays.find((item) => item.studentId === studentId);
  const [overrideScore, setOverrideScore] = useState(essay?.overrideScore?.toString() ?? "");
  const [overrideNotes, setOverrideNotes] = useState(essay?.overrideNotes ?? "");

  if (!assignment || !essay) return <Missing />;
  const result = essay.result as GradingResult | undefined;
  const score = scoreValue(essay);

  const save = () => {
    updateAssignment(assignment.id, (current) => ({
      ...current,
      essays: current.essays.map((item) => item.studentId === essay.studentId ? { ...item, overrideScore: overrideScore ? Number(overrideScore) : undefined, overrideNotes, reviewed: true, status: "reviewed" } : item),
    }));
  };

  return (
    <Shell>
      <div className="mb-4 flex justify-between"><Link href={`/assignment/${assignment.id}/dashboard`} className="text-amber-200">Back to dashboard</Link><span className="text-white/70">{essay.studentName}</span></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl bg-white p-6 shadow-2xl"><h1 className="font-serif text-3xl font-bold">Original answer</h1><div className="mt-5 whitespace-pre-wrap rounded-2xl bg-slate-50 p-5 leading-8 text-slate-700">{renderHighlighted(essay.text, result)}</div></section>
        <section className="rounded-3xl bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between"><h2 className="font-serif text-3xl font-bold">AI Feedback</h2><span className={`rounded-2xl border px-5 py-3 text-3xl font-black ${scoreTone(score)}`}>{score}/{assignment.maxMarks}</span></div>
          {essay.overrideScore !== undefined && <div className="mt-3 rounded-xl bg-amber-100 px-4 py-2 text-sm font-bold text-amber-900">Teacher override applied</div>}
          <div className="mt-5 space-y-3">{result?.line_feedback.map((item, index) => <div key={`${item.quote}-${index}`} className={`rounded-2xl border p-4 ${severityTone(item.severity)}`}><div className="font-bold">“{item.quote}”</div><p className="mt-2">{item.feedback}</p><div className="mt-2 text-xs font-bold uppercase tracking-wide opacity-70">{item.rubric_criterion}</div></div>)}</div>
          <div className="mt-5 rounded-2xl bg-slate-50 p-5"><h3 className="font-bold">Overall comment</h3><p className="mt-2 text-slate-700">{result?.overall_comment}</p></div>
          <div className="mt-4 rounded-2xl bg-amber-50 p-5"><h3 className="font-bold text-amber-900">What Good Looks Like</h3><p className="mt-2 text-amber-950">{result?.what_good_looks_like}</p></div>
          <div className="mt-5 rounded-2xl border border-slate-200 p-5"><h3 className="font-serif text-xl font-bold">Teacher override</h3><input value={overrideScore} onChange={(event) => setOverrideScore(event.target.value)} type="number" className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-3" placeholder="Editable score" /><textarea value={overrideNotes} onChange={(event) => setOverrideNotes(event.target.value)} className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-3" rows={4} placeholder="Editable notes" /><button onClick={save} className="mt-3 rounded-xl bg-slate-950 px-5 py-3 font-bold text-white">Save Override</button></div>
        </section>
      </div>
    </Shell>
  );
}

function renderHighlighted(text: string, result?: GradingResult) {
  if (!result?.line_feedback.length) return text;
  const feedback = result.line_feedback.filter((item) => item.quote && text.includes(item.quote));
  if (!feedback.length) return text;
  const first = feedback[0];
  const parts = text.split(first.quote);
  return parts.map((part, index) => <span key={index}>{part}{index < parts.length - 1 && <span title={first.feedback} className={`rounded px-1 ${first.severity === "strength" ? "bg-emerald-100" : first.severity === "critical" ? "bg-red-100" : "bg-amber-100"}`}>{first.quote}</span>}</span>);
}

function Dashboard() {
  const { id } = useParams<{ id: string }>();
  const { assignments } = useAssignments();
  const assignment = assignments.find((item) => item.id === id);
  const [sort, setSort] = useState<"name" | "score">("score");
  if (!assignment) return <Missing />;
  const distribution = [{ band: "1–3", count: 0 }, { band: "4–6", count: 0 }, { band: "7–8", count: 0 }, { band: "9–10", count: 0 }];
  assignment.essays.forEach((essay) => { const score = scoreValue(essay); if (score <= 3) distribution[0].count++; else if (score <= 6) distribution[1].count++; else if (score <= 8) distribution[2].count++; else distribution[3].count++; });
  const criteria = Array.from(new Set(assignment.essays.flatMap((essay) => Object.keys(essay.result?.concept_scores ?? {}))));
  const sorted = [...assignment.essays].sort((a, b) => sort === "name" ? a.studentName.localeCompare(b.studentName) : scoreValue(b) - scoreValue(a));
  const exportCsv = () => {
    const rows = [["Student", "Score", "Overridden", "Top weakness", "Status"], ...assignment.essays.map((essay) => [essay.studentName, String(scoreValue(essay)), essay.overrideScore !== undefined ? "Yes" : "No", weakest(essay), essay.reviewed ? "reviewed" : "pending teacher review"] )];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${assignment.name.replace(/\s+/g, "-").toLowerCase()}-grades.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Shell>
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]"><section className="rounded-3xl bg-white p-6 shadow-2xl"><div className="flex justify-between"><div><h1 className="font-serif text-4xl font-bold">Class dashboard</h1><p className="mt-2 text-slate-600">{assignment.name} · {assignment.classSection}</p></div><button onClick={exportCsv} className="h-fit rounded-xl bg-amber-500 px-4 py-3 font-bold text-slate-950">Export CSV</button></div><div className="mt-5 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={distribution}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="band" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#F59E0B" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div></section><section className="rounded-3xl bg-white p-6 shadow-2xl"><h2 className="font-serif text-3xl font-bold">Top insight</h2><p className="mt-4 rounded-2xl bg-slate-950 p-5 text-lg text-white">{assignment.classInsight?.top_insight || "Class insight will appear after grading completes."}</p><div className="mt-5 grid gap-3 md:grid-cols-2"><div className="rounded-2xl bg-red-50 p-4"><div className="font-bold text-red-900">Re-teach topics</div><p className="mt-2 text-red-800">{assignment.classInsight?.reteach_topics.join(", ") || "Pending"}</p></div><div className="rounded-2xl bg-emerald-50 p-4"><div className="font-bold text-emerald-900">Praise topics</div><p className="mt-2 text-emerald-800">{assignment.classInsight?.praise_topics.join(", ") || "Pending"}</p></div></div></section></div>
      <section className="mt-6 rounded-3xl bg-white p-6 shadow-2xl"><h2 className="font-serif text-3xl font-bold">Concept struggles heatmap</h2><div className="mt-4 overflow-auto rounded-2xl border border-slate-200"><table className="w-full min-w-[760px] text-sm"><thead className="bg-slate-100"><tr><th className="p-3 text-left">Criterion</th>{assignment.essays.map((essay) => <th className="p-3 text-center" key={essay.studentId}>{essay.studentName.split(" ")[0]}</th>)}</tr></thead><tbody>{criteria.map((criterion) => <tr key={criterion} className="border-t border-slate-100"><td className="p-3 font-bold">{criterion}</td>{assignment.essays.map((essay) => { const value = essay.result?.concept_scores?.[criterion] ?? 0; return <td key={essay.studentId} className="p-2 text-center"><span className={`inline-flex w-12 justify-center rounded-lg px-2 py-1 font-bold ${value >= 8 ? "bg-emerald-100 text-emerald-900" : value >= 6 ? "bg-amber-100 text-amber-900" : "bg-red-100 text-red-900"}`}>{value}</span></td>; })}</tr>)}</tbody></table></div></section>
      <section className="mt-6 rounded-3xl bg-white p-6 shadow-2xl"><div className="flex justify-between"><h2 className="font-serif text-3xl font-bold">Students</h2><button onClick={() => setSort(sort === "score" ? "name" : "score")} className="rounded-xl border border-slate-200 px-4 py-2 font-bold">Sort by {sort === "score" ? "name" : "score"}</button></div><div className="mt-4 overflow-hidden rounded-2xl border border-slate-200"><table className="w-full text-sm"><thead className="bg-slate-100"><tr><th className="p-4 text-left">Name</th><th className="p-4 text-left">Score</th><th className="p-4 text-left">Top weakness</th><th className="p-4 text-left">Status</th><th className="p-4 text-left">Review</th></tr></thead><tbody>{sorted.map((essay) => <tr key={essay.studentId} className="border-t border-slate-100"><td className="p-4 font-bold">{essay.studentName}</td><td className="p-4"><span className={`rounded-full border px-3 py-1 font-bold ${scoreTone(scoreValue(essay))}`}>{scoreValue(essay)}</span></td><td className="p-4">{weakest(essay)}</td><td className="p-4">{essay.reviewed ? "reviewed" : "pending teacher review"}</td><td className="p-4"><Link className="font-bold text-amber-700" href={`/assignment/${assignment.id}/essay/${essay.studentId}`}>Open</Link></td></tr>)}</tbody></table></div></section>
    </Shell>
  );
}

function weakest(essay: GradedEssay) {
  const entries = Object.entries(essay.result?.concept_scores ?? {});
  if (!entries.length) return "Pending";
  return entries.sort((a, b) => a[1] - b[1])[0][0];
}

function Demo() {
  const full = "Your conclusion names the topic, but it does not reconnect to your thesis. Try ending with: 'Therefore, school uniforms protect equality while allowing students to express identity through ideas, conduct, and achievement.'";
  const [text, setText] = useState("");
  useEffect(() => { let i = 0; const timer = window.setInterval(() => { i += 2; setText(full.slice(0, i)); if (i >= full.length) window.clearInterval(timer); }, 35); return () => window.clearInterval(timer); }, []);
  return <Shell><div className="rounded-3xl bg-white p-8 shadow-2xl"><h1 className="font-serif text-4xl font-bold">Before vs. After</h1><div className="mt-6 grid gap-6 lg:grid-cols-2"><div className="rounded-3xl border border-red-100 bg-red-50 p-6"><div className="text-sm font-bold uppercase tracking-wide text-red-700">Typical feedback</div><p className="mt-6 font-serif text-4xl font-bold text-red-950">Needs improvement — 6/10</p><p className="mt-4 text-red-800">The student knows something is wrong, but not what to fix next.</p></div><div className="rounded-3xl border border-emerald-100 bg-emerald-50 p-6"><div className="text-sm font-bold uppercase tracking-wide text-emerald-700">EssayAI feedback</div><p className="mt-6 min-h-44 text-xl leading-8 text-emerald-950">{text}<span className="animate-pulse">|</span></p></div></div></div></Shell>;
}

function Missing() {
  return <Shell><div className="rounded-3xl bg-white p-10 text-center shadow-2xl"><h1 className="font-serif text-3xl font-bold">Assignment not found</h1><Link href="/" className="mt-4 inline-flex rounded-xl bg-slate-950 px-5 py-3 font-bold text-white">Return home</Link></div></Shell>;
}

function Router() {
  return <Switch><Route path="/" component={Home} /><Route path="/assignment/new" component={NewAssignment} /><Route path="/assignment/:id/grading" component={GradingProgress} /><Route path="/assignment/:id/essay/:studentId" component={ReviewEssay} /><Route path="/assignment/:id/dashboard" component={Dashboard} /><Route path="/demo" component={Demo} /><Route component={Missing} /></Switch>;
}

function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}><Router /></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}

export default App;
