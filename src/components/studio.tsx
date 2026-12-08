import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BookOpenCheck,
  Copy,
  FilePen,
  Play,
  RefreshCw,
  ScrollText,
  Stamp,
} from "lucide-react";
import { FAMILIES, familyById, judgeOutput } from "@/lib/tht/bank";
import {
  SOURCES,
  buildExam,
  examCode,
  starterFor,
  type Exam,
  type ExamProblem,
  type Mode,
} from "@/lib/tht/core";
import { runPython } from "@/lib/tht/py";

type View = "soan" | "cham" | "dapan";

type FailShow = { input: string; expected: string; got: string; error?: string };

type Bucket = {
  passed: number;
  total: number;
  awarded: number;
  fails: FailShow[];
};

type Grade = {
  sample?: Bucket;
  sub40?: Bucket;
  sub60?: Bucket;
  full?: Bucket;
};

type Prefs = {
  seed: number;
  sourceId: string;
  mode: Mode;
  view: View;
  active: number;
  codes: Record<string, string>;
};

const STORE = "tht-bang-a-studio-v1";

const DEFAULTS: Prefs = {
  seed: 20260524,
  sourceId: "hoa-khanh",
  mode: "goc",
  view: "soan",
  active: 0,
  codes: {},
};

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      ...DEFAULTS,
      ...parsed,
      codes: parsed.codes ?? {},
      mode: parsed.mode === "bien" ? "bien" : "goc",
    };
  } catch {
    return DEFAULTS;
  }
}

function clip(s: string, n = 320) {
  const t = s.replace(/\r/g, "");
  return t.length > n ? `${t.slice(0, n)}…` : t;
}

function codeKey(exam: Exam, problem: ExamProblem) {
  return `${exam.seed}:${exam.sourceId}:${exam.mode}:${problem.key}`;
}

async function runBucket(
  problem: ExamProblem,
  code: string,
  tests: { input: string }[],
  points: number,
  onStep: (i: number, n: number) => void,
): Promise<Bucket> {
  let passed = 0;
  const fails: FailShow[] = [];
  for (let i = 0; i < tests.length; i++) {
    onStep(i + 1, tests.length);
    await new Promise((r) => setTimeout(r, 0));
    const input = tests[i].input;
    const ran = runPython(code, input);
    const expected = familyById(problem.familyId).solve(input);
    if (!ran.ok) {
      if (fails.length < 2) fails.push({ input, expected, got: "", error: ran.error });
    } else if (judgeOutput(problem.familyId, input, ran.output).ok) {
      passed++;
    } else if (fails.length < 2) {
      fails.push({ input, expected, got: ran.output });
    }
  }
  return {
    passed,
    total: tests.length,
    awarded: tests.length > 0 && passed === tests.length ? points : 0,
    fails,
  };
}

export function Studio() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);
  const [grades, setGrades] = useState<Record<string, Grade>>({});
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    setPrefs(loadPrefs());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORE, JSON.stringify(prefs));
  }, [prefs, hydrated]);

  const exam = useMemo(
    () => buildExam(FAMILIES, { seed: prefs.seed, sourceId: prefs.sourceId, mode: prefs.mode }),
    [prefs.seed, prefs.sourceId, prefs.mode],
  );

  const active = Math.min(prefs.active, Math.max(0, exam.problems.length - 1));
  const problem = exam.problems[active];

  function patch(p: Partial<Prefs>) {
    setPrefs((cur) => ({ ...cur, ...p }));
  }

  function currentCode() {
    if (!problem) return "";
    const key = codeKey(exam, problem);
    return key in prefs.codes ? prefs.codes[key] : starterFor(problem.title);
  }

  function setCode(next: string) {
    if (!problem) return;
    patch({ codes: { ...prefs.codes, [codeKey(exam, problem)]: next } });
  }

  const gradedScores = exam.problems.map((p) => {
    const g = grades[`${exam.id}:${p.key}`];
    if (!g || (!g.sub40 && !g.sub60)) return null;
    return (g.sub40?.awarded ?? 0) + (g.sub60?.awarded ?? 0);
  });
  const done = gradedScores.filter((s) => s !== null) as number[];
  const mean = done.length ? Math.round(done.reduce((a, b) => a + b, 0) / done.length) : null;

  async function gradeOne(target: ExamProblem, code: string, kind: "sample" | "sub40" | "sub60" | "full" | "both") {
    const id = `${exam.id}:${target.key}`;
    const jobs: { name: keyof Grade; tests: { input: string }[]; points: number; label: string }[] = [];
    if (kind === "sample" || kind === "both") {
      jobs.push({ name: "sample", tests: target.samples, points: 0, label: "ví dụ" });
    }
    if (kind === "sub40" || kind === "both") {
      jobs.push({ name: "sub40", tests: target.sub40, points: 40, label: "subtest 40%" });
    }
    if (kind === "sub60" || kind === "both") {
      jobs.push({ name: "sub60", tests: target.sub60, points: 60, label: "subtest 60%" });
    }
    if (kind === "full") {
      jobs.push({ name: "full", tests: target.full, points: 0, label: "full test" });
    }
    for (const job of jobs) {
      const bucket = await runBucket(target, code, job.tests, job.points, (i, n) => {
        setStatus(`${target.title} · ${job.label} · ${i}/${n}`);
      });
      setGrades((cur) => ({
        ...cur,
        [id]: { ...(cur[id] ?? {}), [job.name]: bucket },
      }));
    }
    setStatus("");
  }

  async function gradeActive(kind: "sample" | "sub40" | "sub60" | "full" | "both") {
    if (!problem || busy) return;
    setBusy(true);
    setNote("");
    try {
      await gradeOne(problem, currentCode(), kind);
    } finally {
      setBusy(false);
    }
  }

  async function gradeAll() {
    if (busy) return;
    setBusy(true);
    setNote("");
    try {
      for (const p of exam.problems) {
        const key = codeKey(exam, p);
        const code = key in prefs.codes ? prefs.codes[key] : starterFor(p.title);
        await gradeOne(p, code, "both");
      }
    } finally {
      setBusy(false);
    }
  }

  async function proveSolution() {
    if (!problem || busy) return;
    setBusy(true);
    setNote("");
    try {
      await gradeOne(problem, problem.code, "both");
      await gradeOne(problem, problem.code, "full");
      setNote("Code chuẩn đã chạy trên ví dụ, subtest 40%, subtest 60% và full test.");
    } finally {
      setBusy(false);
    }
  }

  function downloadPaper() {
    const lines: string[] = [];
    lines.push(`HỘI THI TIN HỌC TRẺ — BẢNG A TIỂU HỌC`);
    lines.push(exam.headline);
    lines.push(`Mã đề ${exam.id} · ${exam.minutes} phút · ${prefs.mode === "goc" ? "Bám ví dụ gốc" : "Biến thể số liệu"}`);
    lines.push("");
    exam.problems.forEach((p, i) => {
      lines.push(`Bài ${i + 1}. ${p.title} (${p.diem} điểm) — ${p.source}`);
      lines.push(`Tệp: ${p.fileName}`);
      p.paragraphs.forEach((para) => lines.push(para));
      lines.push(`Dữ liệu vào: ${p.inputFormat}`);
      lines.push(`Dữ liệu ra: ${p.outputFormat}`);
      p.samples.forEach((s, k) => {
        lines.push(`Ví dụ ${k + 1}`);
        lines.push("Input:");
        lines.push(s.input);
        lines.push("Output:");
        lines.push(s.output);
        if (s.explain) lines.push(`Giải thích: ${s.explain}`);
      });
      lines.push(`Subtest 40%: ${p.sub40Note}`);
      lines.push(`Subtest 60%: ${p.sub60Note}`);
      lines.push("");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exam.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-md border-2 border-seal bg-sealsoft text-sm font-bold tracking-wide text-seal">
            THT
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-seal">Năm học 2025–2026</p>
            <h1 className="text-xl font-semibold text-ink sm:text-2xl">Phòng soạn đề Tin học trẻ</h1>
            <p className="text-sm text-muted">Bảng A · Khối tiểu học · Chấm subtest 40% và 60%</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm text-ink">{exam.id}</p>
            <p className="text-xs text-muted">{mean === null ? "Chưa chấm" : `Trung bình ${mean}/100`}</p>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3">
          <Tab icon={<ScrollText size={16} />} on={prefs.view === "soan"} onClick={() => patch({ view: "soan" })}>
            Soạn đề
          </Tab>
          <Tab icon={<FilePen size={16} />} on={prefs.view === "cham"} onClick={() => patch({ view: "cham" })}>
            Phòng chấm
          </Tab>
          <Tab icon={<BookOpenCheck size={16} />} on={prefs.view === "dapan"} onClick={() => patch({ view: "dapan" })}>
            Đáp án chuẩn
          </Tab>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {prefs.view === "soan" ? (
          <Compose
            exam={exam}
            mode={prefs.mode}
            sourceId={prefs.sourceId}
            onSource={(sourceId) => {
              setGrades({});
              patch({ sourceId, active: 0, seed: prefs.seed });
            }}
            onMode={(mode) => {
              setGrades({});
              patch({ mode, active: 0 });
            }}
            onReshuffle={() => {
              const seed = (Date.now() ^ (Math.floor(Math.random() * 1e9))) >>> 0;
              setGrades({});
              patch({ seed: seed || 1, active: 0 });
            }}
            onEnter={() => patch({ view: "cham", active: 0 })}
            onDownload={downloadPaper}
          />
        ) : null}

        {prefs.view === "cham" && problem ? (
          <Solve
            exam={exam}
            problem={problem}
            active={active}
            grades={grades}
            code={currentCode()}
            busy={busy}
            status={status}
            mean={mean}
            gradedCount={done.length}
            onPick={(index) => patch({ active: index })}
            onCode={setCode}
            onRun={() => void gradeActive("sample")}
            on40={() => void gradeActive("sub40")}
            on60={() => void gradeActive("sub60")}
            onBoth={() => void gradeActive("both")}
            onFull={() => void gradeActive("full")}
            onAll={() => void gradeAll()}
            onAnswer={() => patch({ view: "dapan" })}
          />
        ) : null}

        {prefs.view === "dapan" && problem ? (
          <Answer
            exam={exam}
            problem={problem}
            active={active}
            grade={grades[`${exam.id}:${problem.key}`]}
            busy={busy}
            status={status}
            note={note}
            onPick={(index) => patch({ active: index })}
            onProve={() => void proveSolution()}
            onCopyCode={() => {
              const key = codeKey(exam, problem);
              patch({ codes: { ...prefs.codes, [key]: problem.code }, view: "cham" });
              setNote("Đã chép lời giải vào bài làm.");
            }}
          />
        ) : null}
      </main>
    </div>
  );
}

function Tab({
  children,
  on,
  onClick,
  icon,
}: {
  children: string;
  on: boolean;
  onClick: () => void;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium ${
        on ? "bg-ink text-sealink" : "bg-paper text-ink"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

function Compose({
  exam,
  mode,
  sourceId,
  onSource,
  onMode,
  onReshuffle,
  onEnter,
  onDownload,
}: {
  exam: Exam;
  mode: Mode;
  sourceId: string;
  onSource: (id: string) => void;
  onMode: (mode: Mode) => void;
  onReshuffle: () => void;
  onEnter: () => void;
  onDownload: () => void;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_1fr]">
      <aside className="space-y-4">
        <section className="rounded-card border border-line bg-card p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Nguồn đề</h2>
          <div className="mt-3 grid gap-2">
            <Choice on={sourceId === "tron"} onClick={() => onSource("tron")}>
              Trộn năm nguồn
            </Choice>
            {SOURCES.map((s) => (
              <Choice key={s.id} on={sourceId === s.id} onClick={() => onSource(s.id)}>
                {s.name}
              </Choice>
            ))}
          </div>
        </section>
        <section className="rounded-card border border-line bg-card p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Cách ra số</h2>
          <div className="mt-3 grid gap-2">
            <Choice on={mode === "goc"} onClick={() => onMode("goc")}>
              Bám ví dụ gốc
            </Choice>
            <Choice on={mode === "bien"} onClick={() => onMode("bien")}>
              Biến thể số liệu
            </Choice>
          </div>
          <p className="mt-3 text-sm text-muted">
            Ví dụ gốc giữ mẫu trong đề chính thức. Biến thể đổi số, vẫn đúng dạng bài. Test ẩn luôn được sinh mới theo mã đề.
          </p>
        </section>
      </aside>

      <article className="border-2 border-ink bg-card p-1">
        <div className="border border-ink px-4 py-5 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted">Đề chính thức · luyện tập</p>
              <h2 className="mt-1 text-2xl font-semibold">Đề thi bảng A — khối tiểu học</h2>
              <p className="mt-1 text-sm text-muted">
                {exam.headline} · {exam.minutes} phút · mã {exam.id}
              </p>
            </div>
            <div className="flex h-20 w-20 rotate-[-8deg] items-center justify-center rounded-full border-2 border-seal text-center text-xs font-semibold uppercase leading-tight text-seal">
              Đề
              <br />
              chính
              <br />
              thức
            </div>
          </div>

          <ol className="mt-6 divide-y divide-line border-y border-line">
            {exam.problems.map((p, i) => (
              <li key={p.key} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                <div>
                  <p className="font-medium">
                    Bài {i + 1}. {p.title}
                  </p>
                  <p className="text-sm text-muted">
                    {p.source} · {p.fileName}
                  </p>
                </div>
                <p className="font-mono text-sm tabular-nums text-ink">{p.diem} điểm</p>
              </li>
            ))}
          </ol>

          <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-md bg-sealsoft px-3 py-3 text-ink">
              <p className="font-semibold">Subtest 40%</p>
              <p className="mt-1 text-muted">Ràng buộc nhỏ. Lời giải thẳng cũng có thể qua.</p>
            </div>
            <div className="rounded-md bg-mosssoft px-3 py-3 text-ink">
              <p className="font-semibold text-moss">Subtest 60%</p>
              <p className="mt-1 text-muted">Ràng buộc lớn. Cần đúng công thức hoặc thuật toán.</p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            {exam.problems.map((p, i) => (
              <ProblemSheet key={p.key} index={i} problem={p} />
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onEnter}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-seal px-4 text-sm font-semibold text-sealink"
            >
              <Stamp size={16} />
              Vào phòng chấm
            </button>
            <button
              type="button"
              onClick={onReshuffle}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium"
            >
              <RefreshCw size={16} />
              Soạn mã đề khác
            </button>
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium"
            >
              Tải đề .txt
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

function ProblemSheet({ index, problem }: { index: number; problem: ExamProblem }) {
  return (
    <section>
      <h3 className="text-lg font-semibold">
        Bài {index + 1}. {problem.title}
      </h3>
      <div className="mt-2 space-y-2 text-sm">
        {problem.paragraphs.map((para) => (
          <p key={para}>{para}</p>
        ))}
        <p>
          <span className="font-semibold">Dữ liệu vào: </span>
          {problem.inputFormat}
        </p>
        <p>
          <span className="font-semibold">Dữ liệu ra: </span>
          {problem.outputFormat}
        </p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-2 pr-3 font-medium">Dữ liệu vào</th>
              <th className="py-2 pr-3 font-medium">Dữ liệu ra</th>
              <th className="py-2 font-medium">Giải thích</th>
            </tr>
          </thead>
          <tbody>
            {problem.samples.map((s) => (
              <tr key={s.input} className="border-b border-line align-top">
                <td className="py-2 pr-3">
                  <pre className="font-mono text-xs whitespace-pre-wrap">{s.input}</pre>
                </td>
                <td className="py-2 pr-3">
                  <pre className="font-mono text-xs whitespace-pre-wrap">{s.output}</pre>
                </td>
                <td className="py-2 text-muted">{s.explain}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 space-y-1 text-sm text-muted">
        {problem.constraints.map((c) => (
          <li key={c}>{c}</li>
        ))}
        <li>{problem.sub40Note}</li>
        <li>{problem.sub60Note}</li>
      </ul>
    </section>
  );
}

function Choice({ children, on, onClick }: { children: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-11 rounded-md px-3 text-left text-sm ${on ? "bg-ink text-sealink" : "bg-paper text-ink"}`}
    >
      {children}
    </button>
  );
}

function Solve({
  exam,
  problem,
  active,
  grades,
  code,
  busy,
  status,
  mean,
  gradedCount,
  onPick,
  onCode,
  onRun,
  on40,
  on60,
  onBoth,
  onFull,
  onAll,
  onAnswer,
}: {
  exam: Exam;
  problem: ExamProblem;
  active: number;
  grades: Record<string, Grade>;
  code: string;
  busy: boolean;
  status: string;
  mean: number | null;
  gradedCount: number;
  onPick: (i: number) => void;
  onCode: (s: string) => void;
  onRun: () => void;
  on40: () => void;
  on60: () => void;
  onBoth: () => void;
  onFull: () => void;
  onAll: () => void;
  onAnswer: () => void;
}) {
  const grade = grades[`${exam.id}:${problem.key}`];
  const lines = code.split("\n");
  return (
    <div className="grid gap-5 lg:grid-cols-[16rem_1fr]">
      <aside className="space-y-3">
        <div className="rounded-card border border-line bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Mã {exam.id}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{mean === null ? "—" : `${mean}`}</p>
          <p className="text-sm text-muted">trung bình {gradedCount}/4 bài đã chấm, thang 100</p>
          <button
            type="button"
            disabled={busy}
            onClick={onAll}
            className="mt-3 h-11 w-full rounded-full bg-ink text-sm font-medium text-sealink disabled:opacity-50"
          >
            Chấm cả đề
          </button>
        </div>
        <div className="grid gap-2">
          {exam.problems.map((p, i) => {
            const g = grades[`${exam.id}:${p.key}`];
            const score =
              g && (g.sub40 || g.sub60) ? (g.sub40?.awarded ?? 0) + (g.sub60?.awarded ?? 0) : null;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => onPick(i)}
                className={`rounded-md border px-3 py-3 text-left ${
                  i === active ? "border-ink bg-card" : "border-line bg-paper"
                }`}
              >
                <span className="block text-sm font-medium">
                  Bài {i + 1}. {p.title}
                </span>
                <span className="mt-1 flex gap-2 text-xs">
                  <Mini ok={g?.sub40?.awarded === 40} label="40%" />
                  <Mini ok={g?.sub60?.awarded === 60} label="60%" />
                  <Mini ok={Boolean(g?.full && g.full.passed === g.full.total && g.full.total > 0)} label="Full" />
                  <span className="ml-auto font-mono tabular-nums text-muted">{score === null ? "—" : score}</span>
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="space-y-4">
        <article className="rounded-card border border-line bg-card p-4 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-seal">{problem.source}</p>
          <h2 className="mt-1 text-2xl font-semibold">{problem.title}</h2>
          <div className="mt-3 space-y-2 text-sm">
            {problem.paragraphs.map((para) => (
              <p key={para}>{para}</p>
            ))}
            <p>
              <span className="font-semibold">Vào: </span>
              {problem.inputFormat}
            </p>
            <p>
              <span className="font-semibold">Ra: </span>
              {problem.outputFormat}
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-sealsoft px-3 py-1 text-seal">{problem.sub40Note}</span>
            <span className="rounded-full bg-mosssoft px-3 py-1 text-moss">{problem.sub60Note}</span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-2 pr-3 font-medium">Vào</th>
                  <th className="py-2 pr-3 font-medium">Ra</th>
                  <th className="py-2 font-medium">Giải thích</th>
                </tr>
              </thead>
              <tbody>
                {problem.samples.map((s) => (
                  <tr key={s.input + s.output} className="border-b border-line align-top">
                    <td className="py-2 pr-3">
                      <pre className="font-mono text-xs whitespace-pre-wrap">{s.input}</pre>
                    </td>
                    <td className="py-2 pr-3">
                      <pre className="font-mono text-xs whitespace-pre-wrap">{s.output}</pre>
                    </td>
                    <td className="py-2 text-muted">{s.explain}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <section className="rounded-card border border-line bg-card p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="font-semibold">Bài làm Python</h3>
            <p className="text-xs text-muted">// là chia nguyên · Tab thụt 4 dấu cách</p>
          </div>
          <div className="max-h-96 overflow-auto rounded-md border border-line bg-paper">
            <div className="grid grid-cols-[2.25rem_1fr]">
              <div className="select-none py-3 text-right font-mono text-xs leading-5 text-muted" aria-hidden>
                {lines.map((_, i) => (
                  <div key={i} className="pr-2">
                    {i + 1}
                  </div>
                ))}
              </div>
              <textarea
                value={code}
                spellCheck={false}
                rows={Math.max(lines.length, 12)}
                onChange={(e) => onCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Tab") return;
                  e.preventDefault();
                  const el = e.currentTarget;
                  const start = el.selectionStart;
                  const end = el.selectionEnd;
                  const next = `${code.slice(0, start)}    ${code.slice(end)}`;
                  onCode(next);
                  requestAnimationFrame(() => {
                    el.selectionStart = start + 4;
                    el.selectionEnd = start + 4;
                  });
                }}
                className="w-full resize-none bg-transparent py-3 pr-3 font-mono text-sm leading-5 text-ink outline-none"
                aria-label="Ô soạn Python"
              />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Action disabled={busy} onClick={onRun}>
              <Play size={15} /> Chạy ví dụ
            </Action>
            <Action disabled={busy} onClick={on40}>
              Chấm 40%
            </Action>
            <Action disabled={busy} onClick={on60}>
              Chấm 60%
            </Action>
            <button
              type="button"
              disabled={busy}
              onClick={onBoth}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-seal px-4 text-sm font-semibold text-sealink disabled:opacity-50"
            >
              Chấm hai subtest
            </button>
            <Action disabled={busy} onClick={onFull}>
              Thử full test
            </Action>
            <Action disabled={busy} onClick={onAnswer}>
              <BookOpenCheck size={15} /> Xem đáp án
            </Action>
          </div>
          {status ? <p className="mt-3 text-sm text-muted">{status}</p> : null}
          <p className="mt-3 text-xs text-muted">
            Subtest chỉ được điểm khi đúng mọi test của mức đó. Full test không cộng điểm luyện — đó là dấu code đã chịu ràng buộc tối đa.
          </p>
        </section>

        {grade ? <GradeBoard grade={grade} multi={problem.familyId === "chuoi"} /> : null}
      </div>
    </div>
  );
}

function Mini({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`rounded px-1.5 py-0.5 ${ok ? "bg-mosssoft text-moss" : "bg-paper text-muted"}`}>{label}</span>
  );
}

function Action({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function GradeBoard({ grade, multi }: { grade: Grade; multi: boolean }) {
  const rows: { title: string; bucket?: Bucket; max: string }[] = [
    { title: "Ví dụ", bucket: grade.sample, max: "không tính điểm" },
    { title: "Subtest 40%", bucket: grade.sub40, max: "40 điểm" },
    { title: "Subtest 60%", bucket: grade.sub60, max: "60 điểm" },
    { title: "Full test", bucket: grade.full, max: "xác nhận ràng buộc tối đa" },
  ];
  const total = (grade.sub40?.awarded ?? 0) + (grade.sub60?.awarded ?? 0);
  return (
    <section className="rounded-card border border-line bg-card p-4">
      <div className="flex items-end justify-between gap-3">
        <h3 className="font-semibold">Kết quả chấm</h3>
        <p className="font-mono text-lg tabular-nums">
          {total}
          <span className="text-sm text-muted">/100</span>
        </p>
      </div>
      <ul className="mt-3 space-y-3">
        {rows.map((row) =>
          row.bucket ? (
            <li key={row.title} className="rounded-md border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{row.title}</p>
                <p className={`text-sm font-semibold ${row.bucket.passed === row.bucket.total ? "text-moss" : "text-seal"}`}>
                  {row.bucket.passed}/{row.bucket.total}
                  {row.bucket.awarded > 0 ? ` · ${row.bucket.awarded} điểm` : ""}
                  {row.bucket.passed === row.bucket.total ? " · đạt" : " · chưa đạt"}
                </p>
              </div>
              <p className="text-xs text-muted">{row.max}</p>
              {row.bucket.fails.map((f, i) => (
                <div key={i} className="mt-2 grid gap-2 text-xs sm:grid-cols-3">
                  <Fail label="Vào" text={f.error ? `${clip(f.input)}\n${f.error}` : clip(f.input)} />
                  <Fail label="Đáp án" text={clip(f.expected)} />
                  <Fail label="Bài làm" text={clip(f.got || "(không in)")} />
                </div>
              ))}
              {multi && row.bucket.fails.length > 0 ? (
                <p className="mt-2 text-xs text-muted">Bài này chấp nhận mọi chuỗi lặp đều đúng quy tắc, không chỉ một mẫu.</p>
              ) : null}
            </li>
          ) : null,
        )}
      </ul>
    </section>
  );
}

function Fail({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded bg-paper p-2">
      <p className="font-semibold text-muted">{label}</p>
      <pre className="mt-1 font-mono whitespace-pre-wrap text-ink">{text}</pre>
    </div>
  );
}

function Answer({
  exam,
  problem,
  active,
  grade,
  busy,
  status,
  note,
  onPick,
  onProve,
  onCopyCode,
}: {
  exam: Exam;
  problem: ExamProblem;
  active: number;
  grade?: Grade;
  busy: boolean;
  status: string;
  note: string;
  onPick: (i: number) => void;
  onProve: () => void;
  onCopyCode: () => void;
}) {
  const fullOk = Boolean(grade?.full && grade.full.total > 0 && grade.full.passed === grade.full.total);
  const subOk = grade?.sub40?.awarded === 40 && grade?.sub60?.awarded === 60;
  return (
    <div className="grid gap-5 lg:grid-cols-[16rem_1fr]">
      <aside className="grid gap-2">
        {exam.problems.map((p, i) => (
          <button
            key={p.key}
            type="button"
            onClick={() => onPick(i)}
            className={`rounded-md border px-3 py-3 text-left text-sm ${
              i === active ? "border-ink bg-card font-medium" : "border-line bg-paper"
            }`}
          >
            Bài {i + 1}. {p.title}
          </button>
        ))}
      </aside>
      <article className="rounded-card border border-line bg-card p-4 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-seal">Code chuẩn full test · {problem.fileName}</p>
        <h2 className="mt-1 text-2xl font-semibold">{problem.title}</h2>
        <p className="mt-1 text-sm text-muted">{problem.complexity}</p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
          {problem.idea.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div className="mt-4 overflow-x-auto rounded-md bg-ink p-4">
          <pre className="font-mono text-sm leading-6 whitespace-pre text-sealink">{problem.code}</pre>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onProve}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-moss px-4 text-sm font-semibold text-sealink disabled:opacity-50"
          >
            <Play size={15} />
            Chạy code chuẩn trên full test
          </button>
          <button
            type="button"
            onClick={() => void navigator.clipboard?.writeText(problem.code)}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-medium"
          >
            <Copy size={15} />
            Chép code
          </button>
          <button
            type="button"
            onClick={onCopyCode}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-medium"
          >
            Đưa vào bài làm
          </button>
        </div>
        {status ? <p className="mt-3 text-sm text-muted">{status}</p> : null}
        {note ? <p className="mt-2 text-sm text-moss">{note}</p> : null}
        {subOk && fullOk ? (
          <p className="mt-4 rounded-md bg-mosssoft px-3 py-3 text-sm font-medium text-moss">
            Đạt 100% — subtest 40%, subtest 60% và full test đều đúng.
          </p>
        ) : null}
        {grade ? <div className="mt-4"><GradeBoard grade={grade} multi={problem.familyId === "chuoi"} /></div> : (
          <p className="mt-4 text-sm text-muted">
            Bấm chạy để đối chiếu code chuẩn với ví dụ, hai subtest và bộ full test (cận lớn nhất của đề).
          </p>
        )}
        <p className="mt-4 text-xs text-muted">
          Mã đề đang mở: {examCode(exam.seed)}. Lời giải này đúng với mọi số liệu cùng dạng bài, không chỉ mã đề hiện tại.
        </p>
      </article>
    </div>
  );
}
