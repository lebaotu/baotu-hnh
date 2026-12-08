import { FAMILIES, judgeOutput, solveBanh, solveToMau, solveXep } from "./bank";
import { makeRng } from "./core";
import { runPython } from "./py";

const fails: string[] = [];

function expect(cond: boolean, msg: string) {
  if (!cond) fails.push(msg);
}

const smoke = [
  ["print(1 + 2 * 3)", "", "7"],
  ["a, b = map(int, input().split())\nprint(a + b)", "10 20", "30"],
  ["s = input().strip()\nprint(s[0:2])", "465", "46"],
  ["xs = [3, 1, 2]\nxs.sort()\nprint(xs[0])", "", "1"],
  [
    "def gcd(x, y):\n    while y != 0:\n        r = x % y\n        x = y\n        y = r\n    return x\nprint(gcd(12, 8))",
    "",
    "4",
  ],
] as const;

for (const [code, input, out] of smoke) {
  const r = runPython(code, input);
  if (!r.ok) fails.push(`smoke error: ${r.error}`);
  else if (r.output.trim() !== out) fails.push(`smoke got ${r.output.trim()} want ${out}`);
}

let pyCases = 0;
for (const fam of FAMILIES) {
  for (const mode of ["goc", "bien"] as const) {
    for (const seed of [1, 7, 99]) {
      const rng = makeRng(seed + fam.id.length * 17 + (mode === "goc" ? 3 : 9));
      const bundle = fam.generate(rng, mode);
      const groups = [bundle.samples, bundle.sub40, bundle.sub60, bundle.full];
      for (const group of groups) {
        for (const t of group) {
          const solved = fam.solve(t.input);
          if (fam.id !== "chuoi" && solved !== t.output && solved.replace(/\s+/g, " ").trim() !== t.output.replace(/\s+/g, " ").trim()) {
            fails.push(`${fam.id} solver mismatch\nIN ${t.input.slice(0, 80)}\nSOL ${solved}\nOUT ${t.output}`);
          }
          const ran = runPython(fam.code, t.input);
          pyCases++;
          if (!ran.ok) {
            fails.push(`${fam.id} py error on ${t.input.slice(0, 60)}: ${ran.error}`);
            continue;
          }
          const judged = judgeOutput(fam.id, t.input, ran.output);
          if (!judged.ok) {
            fails.push(
              `${fam.id} py WA\nIN ${t.input.slice(0, 80)}\nGOT ${ran.output.trim().slice(0, 120)}\nEXP ${judged.expected.trim().slice(0, 120)}`,
            );
          }
        }
      }
    }
  }
}

for (let n = 0; n <= 2500; n++) {
  let best = 0;
  const big = Math.floor(n / 210);
  for (let x = Math.max(0, big - 2); x <= big; x++) {
    const rem1 = n - 210 * x;
    if (rem1 < 0) continue;
    for (let y = 0; y <= Math.floor(rem1 / 38); y++) {
      const z = Math.floor((rem1 - 38 * y) / 9);
      best = Math.max(best, 30 * x + 5 * y + z);
    }
  }
  const got = Number(solveBanh(String(n)));
  if (got !== best) fails.push(`banh ${n} got ${got} brute ${best}`);
}

function bruteXep(N: number, K: number) {
  const g1: number[] = [];
  const g2: number[] = [];
  const g3: number[] = [];
  for (let i = 1; i <= N; i++) {
    if (i % 5 === 0) g1.push(i);
    else if (i % 3 === 0) g2.push(i);
    else g3.push(i);
  }
  g2.reverse();
  return [...g1, ...g2, ...g3][K - 1];
}
for (let N = 1; N <= 60; N++) {
  for (let K = 1; K <= N; K++) {
    const got = Number(solveXep(`${N}\n${K}`));
    const want = bruteXep(N, K);
    if (got !== want) fails.push(`xep N=${N} K=${K} got ${got} want ${want}`);
  }
}

const unc: Record<number, number> = { 2: 3, 3: 2, 4: 6, 5: 3, 6: 9, 8: 12, 14: 21 };
for (const [n, v] of Object.entries(unc)) {
  if (Number(solveToMau(n)) !== v) fails.push(`tomau ${n}`);
}

console.log(`python cases ${pyCases}`);
if (fails.length) {
  console.log(fails.slice(0, 30).join("\n---\n"));
  console.log(`FAILS ${fails.length}`);
  process.exit(1);
}
console.log("ALL OK");
