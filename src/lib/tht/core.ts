export type TestCase = { input: string; output: string };

export type Sample = { input: string; output: string; explain: string };

export type Bundle = {
  samples: Sample[];
  sub40: TestCase[];
  sub60: TestCase[];
  full: TestCase[];
};

export type Rng = {
  next: () => number;
  int: (lo: number, hi: number) => number;
  big: (lo: bigint, hi: bigint) => bigint;
  pick: <T>(xs: readonly T[]) => T;
};

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(lo, hi) {
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    big(lo, hi) {
      if (hi < lo) {
        const t = lo;
        lo = hi;
        hi = t;
      }
      const span = hi - lo + 1n;
      let r = 0n;
      for (let i = 0; i < 4; i++) r = (r << 16n) + BigInt(Math.floor(next() * 65536));
      return lo + (r % span);
    },
    pick(xs) {
      return xs[this.int(0, xs.length - 1)];
    },
  };
}

export function normOut(s: string): string {
  return s
    .replace(/\r/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

export type Mode = "goc" | "bien";

export type Family = {
  id: string;
  sourceId: string;
  source: string;
  title: string;
  fileName: string;
  diem: string;
  paragraphs: string[];
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  sub40: string;
  sub60: string;
  idea: string[];
  complexity: string;
  code: string;
  solve: (input: string) => string;
  accept?: (input: string, actual: string) => boolean;
  generate: (rng: Rng, mode: Mode) => Bundle;
};

export type ExamProblem = {
  key: string;
  familyId: string;
  sourceId: string;
  source: string;
  title: string;
  fileName: string;
  diem: string;
  paragraphs: string[];
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  sub40Note: string;
  sub60Note: string;
  idea: string[];
  complexity: string;
  code: string;
  samples: Sample[];
  sub40: TestCase[];
  sub60: TestCase[];
  full: TestCase[];
};

export type Exam = {
  id: string;
  seed: number;
  mode: Mode;
  sourceId: string;
  minutes: number;
  headline: string;
  problems: ExamProblem[];
};

export const SOURCES = [
  {
    id: "hoa-khanh",
    name: "Phường Hòa Khánh",
    minutes: 90,
    note: "4 bài, mỗi bài 2,5 điểm",
  },
  {
    id: "ngu-hanh-son",
    name: "Phường Ngũ Hành Sơn",
    minutes: 90,
    note: "4 bài, mỗi bài 2,5 điểm",
  },
  {
    id: "thanh-khe",
    name: "Phường Thanh Khê",
    minutes: 100,
    note: "30 + 30 + 25 + 15 điểm",
  },
  {
    id: "da-nang",
    name: "TP Đà Nẵng",
    minutes: 100,
    note: "4 bài, mỗi bài 2,5 điểm",
  },
  {
    id: "dak-lak",
    name: "Tỉnh Đắk Lắk",
    minutes: 100,
    note: "20 + 20 + 30 + 30 điểm",
  },
] as const;

export function sourceById(id: string) {
  return SOURCES.find((s) => s.id === id) ?? SOURCES[0];
}

const PAD = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function examCode(seed: number): string {
  let x = seed >>> 0 || 1;
  let s = "";
  for (let i = 0; i < 4; i++) {
    s += PAD[x % PAD.length];
    x = Math.floor(x / PAD.length) ^ (x * 17 + 9);
  }
  return `A-${s}`;
}

export function buildExam(
  families: Family[],
  opts: { seed: number; sourceId: string; mode: Mode },
): Exam {
  const rng = makeRng(opts.seed);
  const pool =
    opts.sourceId === "tron"
      ? [...families]
      : families.filter((f) => f.sourceId === opts.sourceId);
  const chosen: Family[] = [];
  if (opts.sourceId === "tron") {
    const bag = [...pool];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = rng.int(0, i);
      const t = bag[i];
      bag[i] = bag[j];
      bag[j] = t;
    }
    chosen.push(...bag.slice(0, 4));
  } else {
    chosen.push(...pool);
  }
  const src = opts.sourceId === "tron" ? null : sourceById(opts.sourceId);
  const problems: ExamProblem[] = chosen.map((f, index) => {
    const local = makeRng((opts.seed + index * 97 + f.id.length * 13) >>> 0);
    const bundle = f.generate(local, opts.mode);
    return {
      key: `${f.id}-${index}`,
      familyId: f.id,
      sourceId: f.sourceId,
      source: f.source,
      title: f.title,
      fileName: f.fileName,
      diem: f.diem,
      paragraphs: f.paragraphs,
      inputFormat: f.inputFormat,
      outputFormat: f.outputFormat,
      constraints: f.constraints,
      sub40Note: f.sub40,
      sub60Note: f.sub60,
      idea: f.idea,
      complexity: f.complexity,
      code: f.code,
      samples: bundle.samples,
      sub40: bundle.sub40,
      sub60: bundle.sub60,
      full: bundle.full,
    };
  });
  return {
    id: examCode(opts.seed),
    seed: opts.seed,
    mode: opts.mode,
    sourceId: opts.sourceId,
    minutes: src?.minutes ?? 90,
    headline:
      opts.sourceId === "tron"
        ? "Đề trộn từ năm nguồn 2025–2026"
        : `Theo cấu trúc đề ${src?.name}`,
    problems,
  };
}

export function starterFor(title: string): string {
  return `# ${title}\n# Đọc dữ liệu bằng input(), in kết quả bằng print().\n\n`;
}
