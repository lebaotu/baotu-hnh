import { normOut, type Bundle, type Family, type Mode, type Rng, type TestCase } from "./core";

function tc(solve: (s: string) => string, input: string): TestCase {
  return { input, output: solve(input) };
}

function add(list: TestCase[], solve: (s: string) => string, input: string) {
  if (list.some((t) => t.input === input)) return;
  list.push(tc(solve, input));
}

function sm(solve: (s: string) => string, input: string, explain: string) {
  return { input, output: solve(input), explain };
}

function digits(rng: Rng, n: number, lead = false): string {
  let s = "";
  for (let i = 0; i < n; i++) s += String(rng.int(i === 0 && !lead ? 1 : 0, 9));
  return s;
}

function letters(rng: Rng, n: number): string {
  let s = "";
  for (let i = 0; i < n; i++) s += String.fromCharCode(97 + rng.int(0, 25));
  return s;
}

/* ---------- solvers ---------- */

export function solveTron(input: string): string {
  const [L, R] = input.trim().split(/\s+/).map(BigInt);
  return ((R - 1n) / 10n - L / 10n).toString();
}

export function solveHieu(input: string): string {
  const xs = input
    .trim()
    .split(/\s+/)
    .map(BigInt)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  let m = xs[1] - xs[0];
  for (let i = 2; i < xs.length; i++) {
    const d = xs[i] - xs[i - 1];
    if (d < m) m = d;
  }
  return m.toString();
}

export function solveMay(input: string): string {
  const s = input.trim();
  let ans = 0;
  for (const ch of s) {
    const d = Number(ch);
    ans += Math.min(Math.abs(d - 4), Math.abs(d - 8));
  }
  return String(ans);
}

export function solveThe(input: string): string {
  const [ns, ms] = input.trim().split(/\s+/);
  const n = Number(ns);
  const m = Number(ms);
  const rec = (pos: number, sum: number): number => {
    if (pos === m) return sum === n ? 1 : 0;
    let ways = 0;
    const start = pos === 0 ? 1 : 0;
    for (let d = start; d <= 9; d++) if (sum + d <= n) ways += rec(pos + 1, sum + d);
    return ways;
  };
  return String(rec(0, 0));
}

export function solveBanh(input: string): string {
  const N = BigInt(input.trim());
  const big = N / 210n;
  let rem = N % 210n;
  const small = rem / 38n;
  rem %= 38n;
  const one = rem / 9n;
  return (big * 30n + small * 5n + one).toString();
}

export function solveKeo(input: string): string {
  const lines = input.trim().split(/\n/);
  const nums = lines[1]
    .trim()
    .split(/\s+/)
    .map(BigInt)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  for (let i = 1; i < nums.length; i++) if (nums[i] - nums[i - 1] === 1n) return "2";
  return "1";
}

export function solveChuoi(input: string): string {
  const raw = input.replace(/\r/g, "").replace(/\n$/, "").split("\n");
  const k = Number(raw[0].trim());
  const s = (raw[1] ?? "").trim();
  if (k <= 0 || s.length % k !== 0) return "-1";
  const cnt = Array(26).fill(0);
  for (const ch of s) {
    const i = ch.charCodeAt(0) - 97;
    if (i < 0 || i > 25) return "-1";
    cnt[i]++;
  }
  if (cnt.some((c) => c % k !== 0)) return "-1";
  let block = "";
  for (let i = 0; i < 26; i++) block += String.fromCharCode(97 + i).repeat(cnt[i] / k);
  return block.repeat(k);
}

function acceptChuoi(input: string, actual: string): boolean {
  const raw = input.replace(/\r/g, "").replace(/\n$/, "").split("\n");
  const k = Number(raw[0].trim());
  const s = (raw[1] ?? "").trim();
  const out = actual.trim();
  const possible = solveChuoi(input) !== "-1";
  if (out === "-1") return !possible;
  if (!possible || out.length !== s.length || k <= 0 || out.length % k !== 0) return false;
  const a = [...out].sort().join("");
  const b = [...s].sort().join("");
  if (a !== b) return false;
  const block = out.slice(0, out.length / k);
  return block.repeat(k) === out;
}

export function solveTich(input: string): string {
  const parts = input.trim().split(/\n/);
  const arr = parts[1].trim().split(/\s+/).map(BigInt);
  let total = 0n;
  for (const x of arr) total += x;
  let s = 0n;
  let best = 0n;
  for (let i = 0; i < arr.length - 1; i++) {
    s += arr[i];
    const prod = s * (total - s);
    if (prod > best) best = prod;
  }
  return best.toString();
}

export function solveTach(input: string): string {
  const N = BigInt(input.trim());
  return N >= 4n && N % 2n === 0n ? "YES" : "NO";
}

export function solveChenh(input: string): string {
  const s = input.trim();
  for (let i = 1; i < s.length; i++) {
    if (Math.abs(Number(s[i]) - Number(s[i - 1])) === 1) return "YES";
  }
  return "NO";
}

function c1(x: bigint) {
  return x / 5n;
}
function c2(x: bigint) {
  return x / 3n - x / 15n;
}
function c3(x: bigint) {
  return x - x / 3n - x / 5n + x / 15n;
}
function nth(n: bigint, rank: bigint, cnt: (x: bigint) => bigint): bigint {
  let lo = 1n;
  let hi = n;
  let ans = n;
  while (lo <= hi) {
    const mid = (lo + hi) / 2n;
    if (cnt(mid) >= rank) {
      ans = mid;
      hi = mid - 1n;
    } else lo = mid + 1n;
  }
  return ans;
}

export function solveXep(input: string): string {
  const [N, K] = input.trim().split(/\s+/).map(BigInt);
  const g1 = c1(N);
  const g2 = c2(N);
  if (K <= g1) return (5n * K).toString();
  if (K <= g1 + g2) {
    const t = K - g1;
    return nth(N, g2 - t + 1n, c2).toString();
  }
  return nth(N, K - g1 - g2, c3).toString();
}

export function solveToMau(input: string): string {
  const n = BigInt(input.trim());
  const m = (n - 1n) / 2n;
  const total = (n * (n + 1n)) / 2n;
  return (total - 2n * m * (m + 1n)).toString();
}

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function solveQua(input: string): string {
  const [A, B, C] = input.trim().split(/\s+/).map(BigInt);
  const g = gcd(A, gcd(B, C));
  return `${g} ${A / g} ${B / g} ${C / g}`;
}

export function solveKien(input: string): string {
  let remain = BigInt(input.trim());
  let n = 0n;
  let length = 1n;
  let start = 1n;
  for (let guard = 0; guard < 20; guard++) {
    const cnt = 9n * start;
    const cost = cnt * length;
    if (remain < cost) {
      if (remain % length !== 0n) return "0";
      return (n + remain / length).toString();
    }
    remain -= cost;
    n += cnt;
    start *= 10n;
    length += 1n;
  }
  return "0";
}

export function solveMat(input: string): string {
  const s = input.trim();
  let digits = "";
  let T = 0n;
  let cur = "";
  const flush = () => {
    if (cur !== "") {
      T += BigInt(cur);
      cur = "";
    }
  };
  for (const ch of s) {
    if (ch >= "0" && ch <= "9") {
      digits += ch;
      cur += ch;
    } else flush();
  }
  flush();
  if (digits === "") return `0\nKHONG\n${T}`;
  let i = 0;
  while (i < digits.length - 1 && digits[i] === "0") i++;
  const a = digits.slice(i);
  let pos = -1;
  for (let j = 0; j < digits.length; j++) if (digits[j] === "0" || digits[j] === "5") pos = j;
  if (pos < 0) return `${a}\nKHONG\n${T}`;
  let b = digits.slice(0, pos + 1);
  let j = 0;
  while (j < b.length - 1 && b[j] === "0") j++;
  b = b.slice(j);
  return `${a}\n${b}\n${T}`;
}

export function solveDen(input: string): string {
  const [m, n] = input.trim().split(/\s+/).map(BigInt);
  const oddR = (m + 1n) / 2n;
  const evenR = m / 2n;
  const oddC = (n + 1n) / 2n;
  const evenC = n / 2n;
  const xanh = oddR * evenC + evenR * oddC;
  const ddo = oddR * oddC + evenR * evenC;
  return `${xanh}\n${ddo}`;
}

export function solveCot(input: string): string {
  const [N, A, D] = input.trim().split(/\s+/).map(BigInt);
  return ((N * (2n * A + (N - 1n) * D)) / 2n).toString();
}

export function solveCho(input: string): string {
  const N = Number(input.trim());
  if (N < 3) return "1";
  if (N < 6) return "2";
  if (N <= 9) return "3";
  return "4";
}

export function solveDieu(input: string): string {
  const [N, M] = input.trim().split(/\s+/).map(BigInt);
  return (N / M).toString();
}

export function solveLua(input: string): string {
  const [N, A, B] = input.trim().split(/\s+/).map(BigInt);
  return `${N * A} ${N * B}`;
}

/* ---------- families ---------- */

const CODE = {
  tron: `L = int(input())
R = int(input())
print((R - 1) // 10 - L // 10)
`,
  hieu: `a = int(input())
b = int(input())
c = int(input())
d = int(input())
xs = [a, b, c, d]
xs.sort()
ans = xs[1] - xs[0]
if xs[2] - xs[1] < ans:
    ans = xs[2] - xs[1]
if xs[3] - xs[2] < ans:
    ans = xs[3] - xs[2]
print(ans)
`,
  may: `s = input().strip()
ans = 0
for ch in s:
    d = int(ch)
    c4 = abs(d - 4)
    c8 = abs(d - 8)
    if c4 < c8:
        ans = ans + c4
    else:
        ans = ans + c8
print(ans)
`,
  the: `nm = input().split()
n = int(nm[0])
m = int(nm[1])
ans = 0
if m == 1:
    for a in range(1, 10):
        if a == n:
            ans = ans + 1
if m == 2:
    for a in range(1, 10):
        for b in range(0, 10):
            if a + b == n:
                ans = ans + 1
if m == 3:
    for a in range(1, 10):
        for b in range(0, 10):
            for c in range(0, 10):
                if a + b + c == n:
                    ans = ans + 1
if m == 4:
    for a in range(1, 10):
        for b in range(0, 10):
            for c in range(0, 10):
                for d in range(0, 10):
                    if a + b + c + d == n:
                        ans = ans + 1
print(ans)
`,
  banh: `N = int(input())
big = N // 210
rem = N % 210
small = rem // 38
rem = rem % 38
one = rem // 9
print(big * 30 + small * 5 + one)
`,
  keo: `N = int(input())
line = input().split()
a = []
for i in range(N):
    a.append(int(line[i]))
a.sort()
ans = 1
for i in range(1, N):
    if a[i] - a[i - 1] == 1:
        ans = 2
print(ans)
`,
  chuoi: `k = int(input())
s = input().strip()
cnt = []
for i in range(26):
    cnt.append(0)
for ch in s:
    idx = ord(ch) - ord("a")
    cnt[idx] = cnt[idx] + 1
if len(s) % k != 0:
    print(-1)
else:
    ok = True
    for i in range(26):
        if cnt[i] % k != 0:
            ok = False
    if ok == False:
        print(-1)
    else:
        block = ""
        for i in range(26):
            times = cnt[i] // k
            ch = chr(i + ord("a"))
            block = block + ch * times
        print(block * k)
`,
  tich: `N = int(input())
line = input().split()
a = []
total = 0
for i in range(N):
    a.append(int(line[i]))
    total = total + a[i]
best = 0
s = 0
for i in range(N - 1):
    s = s + a[i]
    prod = s * (total - s)
    if prod > best:
        best = prod
print(best)
`,
  tach: `N = int(input())
if N % 2 == 0 and N >= 4:
    print("YES")
else:
    print("NO")
`,
  chenh: `s = input().strip()
ok = False
for i in range(1, len(s)):
    if abs(int(s[i]) - int(s[i - 1])) == 1:
        ok = True
if ok:
    print("YES")
else:
    print("NO")
`,
  xep: `N = int(input())
K = int(input())

def c1(x):
    return x // 5

def c2(x):
    return x // 3 - x // 15

def c3(x):
    return x - x // 3 - x // 5 + x // 15

g1 = c1(N)
g2 = c2(N)
if K <= g1:
    print(5 * K)
else:
    if K <= g1 + g2:
        t = K - g1
        rank = g2 - t + 1
        lo = 1
        hi = N
        ans = N
        while lo <= hi:
            mid = (lo + hi) // 2
            if c2(mid) >= rank:
                ans = mid
                hi = mid - 1
            else:
                lo = mid + 1
        print(ans)
    else:
        rank = K - g1 - g2
        lo = 1
        hi = N
        ans = N
        while lo <= hi:
            mid = (lo + hi) // 2
            if c3(mid) >= rank:
                ans = mid
                hi = mid - 1
            else:
                lo = mid + 1
        print(ans)
`,
  tomau: `n = int(input())
m = (n - 1) // 2
total = n * (n + 1) // 2
print(total - 2 * m * (m + 1))
`,
  qua: `line = input().split()
a = int(line[0])
b = int(line[1])
c = int(line[2])

def gcd(x, y):
    while y != 0:
        r = x % y
        x = y
        y = r
    return x

g = gcd(a, gcd(b, c))
print(g, a // g, b // g, c // g)
`,
  kien: `K = int(input())
remain = K
n = 0
length = 1
start = 1
done = False
while length <= 18:
    cnt = 9 * start
    cost = cnt * length
    if remain < cost:
        if remain % length != 0:
            print(0)
        else:
            print(n + remain // length)
        done = True
        break
    remain = remain - cost
    n = n + cnt
    start = start * 10
    length = length + 1
if done == False:
    print(0)
`,
  mat: `s = input().strip()
digits = ""
T = 0
cur = ""
for ch in s:
    if ch >= "0" and ch <= "9":
        digits = digits + ch
        cur = cur + ch
    else:
        if cur != "":
            T = T + int(cur)
            cur = ""
if cur != "":
    T = T + int(cur)
if digits == "":
    print(0)
    print("KHONG")
    print(T)
else:
    a = digits
    i = 0
    while i < len(a) - 1 and a[i] == "0":
        i = i + 1
    a = a[i:]
    print(a)
    pos = -1
    for i in range(len(digits)):
        if digits[i] == "0" or digits[i] == "5":
            pos = i
    if pos < 0:
        print("KHONG")
    else:
        b = digits[0:pos + 1]
        j = 0
        while j < len(b) - 1 and b[j] == "0":
            j = j + 1
        b = b[j:]
        print(b)
    print(T)
`,
  den: `m = int(input())
n = int(input())
odd_r = (m + 1) // 2
even_r = m // 2
odd_c = (n + 1) // 2
even_c = n // 2
xanh = odd_r * even_c + even_r * odd_c
do = odd_r * odd_c + even_r * even_c
print(xanh)
print(do)
`,
  cot: `line = input().split()
N = int(line[0])
A = int(line[1])
D = int(line[2])
print(N * (2 * A + (N - 1) * D) // 2)
`,
  cho: `N = int(input())
if N < 3:
    print(1)
elif N < 6:
    print(2)
elif N <= 9:
    print(3)
else:
    print(4)
`,
  dieu: `line = input().split()
N = int(line[0])
M = int(line[1])
print(N // M)
`,
  lua: `line = input().split()
N = int(line[0])
A = int(line[1])
B = int(line[2])
print(N * A, N * B)
`,
};

function distinctLine(rng: Rng, n: number, lo: bigint, hi: bigint): string {
  const used = new Set<string>();
  const xs: bigint[] = [];
  let guard = 0;
  while (xs.length < n && guard < n * 30) {
    const x = rng.big(lo, hi);
    const k = x.toString();
    if (!used.has(k)) {
      used.add(k);
      xs.push(x);
    }
    guard++;
  }
  let fill = lo;
  while (xs.length < n) {
    const k = fill.toString();
    if (!used.has(k)) {
      used.add(k);
      xs.push(fill);
    }
    fill += 1n;
  }
  return `${n}\n${xs.join(" ")}`;
}

function arrLine(rng: Rng, n: number, lo: number, hi: number): string {
  const xs: number[] = [];
  for (let i = 0; i < n; i++) xs.push(rng.int(lo, hi));
  return `${n}\n${xs.join(" ")}`;
}

function secret(rng: Rng, n: number): string {
  let s = "";
  for (let i = 0; i < n; i++) {
    if (rng.int(0, 3) === 0) s += String(rng.int(0, 9));
    else s += String.fromCharCode(97 + rng.int(0, 25));
  }
  if (!/\d/.test(s)) s += String(rng.pick(["0", "4", "5", "7"]));
  return s;
}

export const FAMILIES: Family[] = [
  {
    id: "tron",
    sourceId: "hoa-khanh",
    source: "Phường Hòa Khánh",
    title: "Số tròn chục",
    fileName: "BAI1-SOTRONCHUC.py",
    diem: "2,5",
    paragraphs: [
      "Số tròn chục là số có chữ số hàng đơn vị bằng 0. Cho hai số tự nhiên L và R, hãy đếm có bao nhiêu số tròn chục lớn hơn L và nhỏ hơn R.",
    ],
    inputFormat: "Hai dòng, mỗi dòng một số tự nhiên L và R (1 ≤ L < R).",
    outputFormat: "Một số nguyên duy nhất là số lượng số tròn chục trong khoảng (L, R).",
    constraints: ["Full test: R ≤ 10^12.", "Không được viết vòng lặp từ L đến R khi R rất lớn."],
    sub40: "40 điểm — R ≤ 5.000. Vòng lặp vẫn kịp.",
    sub60: "60 điểm — R ≤ 10^12. Cần công thức O(1).",
    idea: [
      "Các số tròn chục là 10, 20, 30, …",
      "Số bội của 10 và nhỏ hơn R là (R − 1) // 10.",
      "Số bội của 10 và nhỏ hơn hoặc bằng L là L // 10.",
      "Đáp án = (R − 1) // 10 − L // 10.",
    ],
    complexity: "O(1) — chịu được R = 10^12.",
    code: CODE.tron,
    solve: solveTron,
    generate(rng, mode: Mode): Bundle {
      const samples =
        mode === "goc"
          ? [sm(solveTron, "5\n31", "Lớn hơn 5 và nhỏ hơn 31: 10, 20, 30.")]
          : [
              sm(solveTron, `${rng.int(1, 40)}\n${rng.int(41, 200)}`, "Đếm bội của 10 nằm hẳn giữa hai mốc."),
              sm(solveTron, "10\n20", "10 và 20 đều không nằm trong khoảng mở."),
            ];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const input of ["5\n31", "10\n20", "1\n10", "9\n11", "20\n21"]) add(sub40, solveTron, input);
      for (let i = 0; i < 4; i++) {
        const R = rng.int(2, 5000);
        const L = rng.int(1, R - 1);
        add(sub40, solveTron, `${L}\n${R}`);
      }
      for (const input of ["1\n1000000000000", "999999999999\n1000000000000", "10\n1000000000000"]) {
        add(sub60, solveTron, input);
      }
      for (let i = 0; i < 4; i++) add(sub60, solveTron, `${rng.big(1n, 10n ** 12n - 1n)}\n${rng.big(2n, 10n ** 12n)}`.split("\n").sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1)).join("\n") === "" ? "1\n2" : (() => {
        let L = rng.big(1n, 10n ** 12n - 1n);
        let R = rng.big(L + 1n, 10n ** 12n);
        return `${L}\n${R}`;
      })());
      add(full, solveTron, "1\n1000000000000");
      add(full, solveTron, "999999999990\n1000000000000");
      add(full, solveTron, `${10n ** 12n - 5n}\n${10n ** 12n}`);
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "hieu",
    sourceId: "hoa-khanh",
    source: "Phường Hòa Khánh",
    title: "Hiệu nhỏ nhất",
    fileName: "BAI2-HIEUNHONHAT.py",
    diem: "2,5",
    paragraphs: [
      "Mỗi đội robot nhận 4 số nguyên. Hiệu của một cặp là trị tuyệt đối của hiệu hai số. Hãy tìm hiệu nhỏ nhất trong mọi cặp.",
    ],
    inputFormat: "Bốn dòng, mỗi dòng một số nguyên A, B, C, D (1 ≤ mỗi số ≤ 10^12).",
    outputFormat: "Một số nguyên là hiệu nhỏ nhất.",
    constraints: ["Chỉ có 4 số, nhưng giá trị có thể rất lớn."],
    sub40: "40 điểm — mỗi số ≤ 10.000.",
    sub60: "60 điểm — mỗi số ≤ 10^12, kể cả các số bằng nhau.",
    idea: [
      "Hiệu nhỏ nhất luôn nằm giữa hai số đứng cạnh nhau sau khi sắp tăng dần.",
      "Sắp 4 số rồi lấy min của ba hiệu kề nhau.",
    ],
    complexity: "O(1) sau khi sắp 4 phần tử.",
    code: CODE.hieu,
    solve: solveHieu,
    generate(rng, mode) {
      const quad = (xs: bigint[]) => xs.join("\n");
      const samples =
        mode === "goc"
          ? [sm(solveHieu, "1\n5\n2\n7", "Các hiệu 4, 1, 6, 3, 2, 5 — nhỏ nhất là 1.")]
          : [sm(solveHieu, quad([5n, 5n, 9n, 1n]), "Hai số bằng nhau cho hiệu 0.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      add(sub40, solveHieu, "1\n5\n2\n7");
      add(sub40, solveHieu, "4\n4\n4\n4");
      for (let i = 0; i < 4; i++) {
        add(sub40, solveHieu, quad([0, 1, 2, 3].map(() => BigInt(rng.int(1, 10000)))));
      }
      add(sub60, solveHieu, "1000000000000\n1\n1000000000000\n2");
      add(sub60, solveHieu, "999999999999\n1000000000000\n3\n8");
      for (let i = 0; i < 4; i++) {
        add(sub60, solveHieu, quad([0, 1, 2, 3].map(() => rng.big(1n, 10n ** 12n))));
      }
      add(full, solveHieu, quad([10n ** 12n, 10n ** 12n, 1n, 10n ** 12n - 1n]));
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "may",
    sourceId: "hoa-khanh",
    source: "Phường Hòa Khánh",
    title: "Số may mắn",
    fileName: "BAI3-SOMAYMAN.py",
    diem: "2,5",
    paragraphs: [
      "Số may mắn chỉ gồm chữ số 4 và 8. Mỗi bước được chọn một chữ số rồi tăng hoặc giảm đúng 1. Hãy tìm số bước ít nhất để biến N thành một số may mắn có cùng số chữ số.",
    ],
    inputFormat: "Một dòng chứa số tự nhiên N (1 ≤ N ≤ 10^12).",
    outputFormat: "Một số nguyên là số bước ít nhất.",
    constraints: ["Không đổi số lượng chữ số.", "Mỗi chữ số biến đổi độc lập."],
    sub40: "40 điểm — N có tối đa 5 chữ số.",
    sub60: "60 điểm — N đến 10^12 (tối đa 13 chữ số).",
    idea: [
      "Chữ số d chỉ cần về 4 hoặc về 8.",
      "Chi phí của chữ số d là min(|d − 4|, |d − 8|).",
      "Cộng chi phí của mọi chữ số.",
    ],
    complexity: "O(số chữ số).",
    code: CODE.may,
    solve: solveMay,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [
              sm(solveMay, "7", "7 thành 8 mất 1 bước."),
              sm(solveMay, "465", "465 → 444 hoặc 484, đều mất 3 bước."),
            ]
          : [sm(solveMay, digits(rng, rng.int(1, 4)), "Mỗi chữ số chọn 4 hoặc 8, lấy khoảng cách nhỏ hơn.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["7", "4", "8", "465", "9", "10"]) add(sub40, solveMay, s);
      for (let i = 0; i < 3; i++) add(sub40, solveMay, digits(rng, rng.int(1, 5)));
      for (const s of ["1000000000000", "444", "888888888888", "13579"]) add(sub60, solveMay, s);
      for (let i = 0; i < 3; i++) add(sub60, solveMay, digits(rng, rng.int(6, 13)));
      add(full, solveMay, "1" + "0".repeat(12));
      add(full, solveMay, "9".repeat(13));
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "the",
    sourceId: "hoa-khanh",
    source: "Phường Hòa Khánh",
    title: "Thẻ thông minh",
    fileName: "BAI4-THETHONGMINH.py",
    diem: "2,5",
    paragraphs: [
      "Có các tấm thẻ ghi số từ 0 đến 9. Hãy đếm số lượng số có đúng m chữ số mà tổng các chữ số bằng n. Chữ số đầu tiên không được là 0.",
    ],
    inputFormat: "Một dòng hai số nguyên n và m (1 ≤ m ≤ 4, 0 ≤ n ≤ 9 × m).",
    outputFormat: "Một số nguyên là số lượng số thỏa mãn.",
    constraints: ["m nhỏ nên có thể thử mọi chữ số."],
    sub40: "40 điểm — m ≤ 2.",
    sub60: "60 điểm — m ≤ 4.",
    idea: [
      "Vì m không quá 4, thử mọi chữ số bằng vòng lặp lồng nhau.",
      "Chữ số hàng đầu chạy từ 1 đến 9, các hàng sau từ 0 đến 9.",
      "Đếm những bộ có tổng đúng bằng n.",
    ],
    complexity: "O(10^m) với m ≤ 4.",
    code: CODE.the,
    solve: solveThe,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [
              sm(solveThe, "10 2", "19, 28, 37, 46, 55, 64, 73, 82, 91."),
              sm(solveThe, "6 3", "Có 21 số có 3 chữ số, tổng bằng 6."),
            ]
          : [sm(solveThe, `${rng.int(1, 9)} ${rng.int(1, 2)}`, "Thử các chữ số, bỏ số có số 0 ở đầu.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["10 2", "1 1", "0 1", "9 1", "0 2", "18 2"]) add(sub40, solveThe, s);
      for (let i = 0; i < 3; i++) add(sub40, solveThe, `${rng.int(0, 18)} ${rng.int(1, 2)}`);
      for (const s of ["6 3", "1 4", "36 4", "0 3", "10 3"]) add(sub60, solveThe, s);
      for (let i = 0; i < 3; i++) {
        const m = rng.int(3, 4);
        add(sub60, solveThe, `${rng.int(0, 9 * m)} ${m}`);
      }
      add(full, solveThe, "20 4");
      add(full, solveThe, "36 4");
      add(full, solveThe, "0 4");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "banh",
    sourceId: "ngu-hanh-son",
    source: "Phường Ngũ Hành Sơn",
    title: "Tặng bánh",
    fileName: "Bai1-tangbanh.py",
    diem: "2,5",
    paragraphs: [
      "Lan có N nghìn đồng để mua bánh: hộp lớn 30 cái giá 210, hộp nhỏ 5 cái giá 38, mua lẻ 1 cái giá 9. Tính số bánh nhiều nhất Lan mua được.",
    ],
    inputFormat: "Một số tự nhiên N.",
    outputFormat: "Một số tự nhiên là số bánh tối đa.",
    constraints: ["Full test: N ≤ 10^12."],
    sub40: "40 điểm — N ≤ 2.000.",
    sub60: "60 điểm — N ≤ 10^12. Không được vòng lặp từng nghìn đồng.",
    idea: [
      "Hộp lớn rẻ nhất theo mỗi cái bánh (7 nghìn), rồi đến hộp nhỏ, cuối cùng là mua lẻ.",
      "Mua nhiều hộp lớn nhất có thể, rồi nhiều hộp nhỏ nhất với số tiền còn lại, phần dư mua lẻ.",
      "Bớt một hộp lớn để mua thêm hộp nhỏ không bao giờ lợi hơn.",
    ],
    complexity: "O(1).",
    code: CODE.banh,
    solve: solveBanh,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [
              sm(solveBanh, "210", "Một hộp lớn: 30 bánh."),
              sm(solveBanh, "257", "1 hộp lớn + 1 hộp nhỏ + 1 chiếc lẻ = 36."),
            ]
          : [sm(solveBanh, String(rng.int(0, 400)), "Ưu tiên hộp lớn, rồi hộp nhỏ, rồi bánh lẻ.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["0", "8", "9", "38", "210", "257", "209"]) add(sub40, solveBanh, s);
      for (let i = 0; i < 3; i++) add(sub40, solveBanh, String(rng.int(0, 2000)));
      for (const s of ["1000000000000", "419", "76", "999999999999"]) add(sub60, solveBanh, s);
      for (let i = 0; i < 3; i++) add(sub60, solveBanh, rng.big(0n, 10n ** 12n).toString());
      add(full, solveBanh, (10n ** 12n).toString());
      add(full, solveBanh, "0");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "keo",
    sourceId: "ngu-hanh-son",
    source: "Phường Ngũ Hành Sơn",
    title: "Chia kẹo",
    fileName: "Bai2-chiakeo.py",
    diem: "2,5",
    paragraphs: [
      "Mỗi viên kẹo mang một số nguyên khác nhau. Trong cùng một hộp không được có hai viên có số màu liên tiếp (ví dụ 5 và 6). Hãy tìm số hộp ít nhất.",
    ],
    inputFormat: "Dòng 1: N, số viên kẹo. Dòng 2: N số nguyên khác nhau.",
    outputFormat: "Một số nguyên là số hộp ít nhất.",
    constraints: ["Full test: 1 ≤ N ≤ 10^5, các số màu đến 10^12."],
    sub40: "40 điểm — N ≤ 100, số màu ≤ 1.000.",
    sub60: "60 điểm — N lớn và số màu đến 10^12.",
    idea: [
      "Hai số chỉ xung đột khi hiệu bằng 1.",
      "Sắp tăng dần. Nếu không có cặp nào đứng cạnh nhau trên trục số thì 1 hộp là đủ.",
      "Nếu có ít nhất một cặp liên tiếp thì cần đúng 2 hộp: nhóm số ở vị trí chẵn và nhóm vị trí lẻ sau khi sắp.",
    ],
    complexity: "O(N log N) vì bước sắp.",
    code: CODE.keo,
    solve: solveKeo,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [
              sm(solveKeo, "4\n2 10 1 20", "1 và 2 liên tiếp nên cần 2 hộp."),
              sm(solveKeo, "1\n42", "Một viên: 1 hộp."),
            ]
          : [sm(solveKeo, "3\n5 6 8", "5 cạnh 6, nên đáp án là 2.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      add(sub40, solveKeo, "4\n2 10 1 20");
      add(sub40, solveKeo, "1\n42");
      add(sub40, solveKeo, "3\n4 8 15");
      for (let i = 0; i < 3; i++) add(sub40, solveKeo, distinctLine(rng, rng.int(1, 12), 1n, 80n));
      add(sub60, solveKeo, "5\n1000000000000 5 6 20 21");
      for (let i = 0; i < 3; i++) add(sub60, solveKeo, distinctLine(rng, rng.int(20, 80), 1n, 10n ** 12n));
      add(full, solveKeo, distinctLine(rng, 4000, 1n, 10n ** 12n));
      const seq: string[] = [];
      for (let i = 1; i <= 3000; i++) seq.push(String(i * 2));
      add(full, solveKeo, `${seq.length}\n${seq.join(" ")}`);
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "chuoi",
    sourceId: "ngu-hanh-son",
    source: "Phường Ngũ Hành Sơn",
    title: "Chuỗi lặp đều",
    fileName: "Bai3-chuoilapdeu.py",
    diem: "2,5",
    paragraphs: [
      "Chuỗi lặp đều k lần là chuỗi tạo bởi một đoạn được viết lại đúng k lần. Hãy sắp xếp lại các ký tự của s để được một chuỗi như vậy. Nếu không được, in -1.",
    ],
    inputFormat: "Dòng 1: k (1 ≤ k ≤ 1000). Dòng 2: chuỗi s gồm chữ thường, độ dài từ 1 đến 10^3.",
    outputFormat: "Một chuỗi hợp lệ, hoặc -1. Có thể có nhiều đáp án; in một đáp án bất kỳ.",
    constraints: ["Phải dùng hết các ký tự của s, không thêm bớt."],
    sub40: "40 điểm — độ dài s ≤ 30.",
    sub60: "60 điểm — độ dài s ≤ 10^3.",
    idea: [
      "Độ dài s phải chia hết cho k, nếu không thì -1.",
      "Mỗi chữ cái cũng phải xuất hiện một số lần chia hết cho k.",
      "Lấy mỗi chữ cái đúng (số lần / k) ký tự để tạo một đoạn, rồi viết đoạn đó k lần.",
    ],
    complexity: "O(|s| + 26).",
    code: CODE.chuoi,
    solve: solveChuoi,
    accept: acceptChuoi,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [
              sm(solveChuoi, "2\nabcd", "Mỗi chữ xuất hiện 1 lần, không chia hết cho 2."),
              sm(solveChuoi, "2\naabbcc", "Một đáp án là abcabc."),
            ]
          : [sm(solveChuoi, `2\n${"ab".repeat(rng.int(1, 3))}`, "Mỗi ký tự phải chia hết cho k.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      add(sub40, solveChuoi, "2\nabcd");
      add(sub40, solveChuoi, "2\naabbcc");
      add(sub40, solveChuoi, "1\nhello");
      add(sub40, solveChuoi, "3\naaa");
      for (let i = 0; i < 3; i++) {
        const k = rng.int(1, 5);
        add(sub40, solveChuoi, `${k}\n${letters(rng, rng.int(1, 24))}`);
      }
      add(sub60, solveChuoi, "4\n" + "abcd".repeat(4));
      add(sub60, solveChuoi, "3\n" + letters(rng, 300));
      for (let i = 0; i < 2; i++) {
        const k = rng.pick([2, 4, 5]);
        const unit = letters(rng, rng.int(1, 8));
        add(sub60, solveChuoi, `${k}\n${(unit.repeat(k) + letters(rng, rng.int(0, 3))).slice(0, 200 + rng.int(0, 200))}`);
      }
      add(full, solveChuoi, "5\n" + "abcde".repeat(200));
      add(full, solveChuoi, "7\n" + letters(rng, 1000));
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "tich",
    sourceId: "ngu-hanh-son",
    source: "Phường Ngũ Hành Sơn",
    title: "Tính tích",
    fileName: "Bai4-tinhtich.py",
    diem: "2,5",
    paragraphs: [
      "Cho dãy N số nguyên dương. Chia dãy thành hai phần không rỗng, giữ nguyên thứ tự: phần trái và phần phải. Gọi S1, S2 là tổng hai phần. Tìm cách chia để S1 × S2 lớn nhất.",
    ],
    inputFormat: "Dòng 1: N (2 ≤ N ≤ 10^5). Dòng 2: N số A[i] (1 ≤ A[i] ≤ 10^6).",
    outputFormat: "Một số nguyên là tích lớn nhất.",
    constraints: ["Tích có thể rất lớn, vượt quá 2^53."],
    sub40: "40 điểm — N ≤ 200.",
    sub60: "60 điểm — N ≤ 10^5. Cần một lần duyệt, không được thử mọi cặp O(N^2).",
    idea: [
      "Vì mọi số đều dương, chỉ cần xét các điểm cắt sau phần tử 1, 2, …, N−1.",
      "Tính tổng toàn bộ, rồi cộng dồn S1 từ trái sang. S2 = tổng − S1.",
      "Giữ tích lớn nhất.",
    ],
    complexity: "O(N).",
    code: CODE.tich,
    solve: solveTich,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [sm(solveTich, "4\n1 2 3 4", "(1+2+3)×4 = 24 là lớn nhất.")]
          : [sm(solveTich, arrLine(rng, rng.int(2, 6), 1, 9), "Thử mọi chỗ cắt, lấy tích lớn nhất.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      add(sub40, solveTich, "4\n1 2 3 4");
      add(sub40, solveTich, "2\n5 5");
      for (let i = 0; i < 3; i++) add(sub40, solveTich, arrLine(rng, rng.int(2, 30), 1, 20));
      for (let i = 0; i < 3; i++) add(sub60, solveTich, arrLine(rng, rng.int(400, 1500), 1, 1000000));
      add(full, solveTich, arrLine(rng, 8000, 1, 1000000));
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "tach",
    sourceId: "thanh-khe",
    source: "Phường Thanh Khê",
    title: "Tách số lẻ",
    fileName: "Bai1.py",
    diem: "30",
    paragraphs: [
      "Cho số tự nhiên N. Hỏi có thể tách N thành tổng của hai số lẻ khác nhau hay không?",
    ],
    inputFormat: "Một số tự nhiên N (1 ≤ N ≤ 10^9).",
    outputFormat: "YES nếu tách được, ngược lại NO.",
    constraints: ["Hai số lẻ phải khác nhau và cùng dương."],
    sub40: "40 điểm — N ≤ 100.",
    sub60: "60 điểm — N ≤ 10^9.",
    idea: [
      "Tổng hai số lẻ luôn là số chẵn, nên N lẻ thì NO.",
      "Hai số lẻ dương khác nhau nhỏ nhất là 1 và 3, tổng bằng 4.",
      "Vậy YES khi và chỉ khi N chẵn và N ≥ 4.",
    ],
    complexity: "O(1).",
    code: CODE.tach,
    solve: solveTach,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [
              sm(solveTach, "12", "12 = 3 + 9 hoặc 5 + 7."),
              sm(solveTach, "7", "7 là số lẻ, không tách được."),
            ]
          : [sm(solveTach, String(rng.int(1, 40)), "Chẵn và ít nhất bằng 4 thì YES.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["12", "7", "1", "2", "3", "4", "6", "100"]) add(sub40, solveTach, s);
      for (const s of ["1000000000", "999999999", "8", "5"]) add(sub60, solveTach, s);
      for (let i = 0; i < 3; i++) add(sub60, solveTach, String(rng.int(1, 1000000000)));
      add(full, solveTach, "1000000000");
      add(full, solveTach, "2");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "chenh",
    sourceId: "thanh-khe",
    source: "Phường Thanh Khê",
    title: "Chênh lệch 1",
    fileName: "Bai2.py",
    diem: "30",
    paragraphs: [
      "Kiểm tra số nguyên dương N có hai chữ số đứng cạnh nhau chênh nhau đúng 1 hay không.",
    ],
    inputFormat: "Một dòng là số N, có thể dài tới 1000 chữ số.",
    outputFormat: "YES hoặc NO.",
    constraints: ["Không đổi N thành số rồi so sánh — phải xét từng cặp chữ số."],
    sub40: "40 điểm — N ≤ 100.",
    sub60: "60 điểm — N có tới 1000 chữ số.",
    idea: [
      "Đọc N như một chuỗi.",
      "Duyệt các cặp chữ số kề nhau, nếu có cặp chênh 1 thì YES.",
    ],
    complexity: "O(số chữ số).",
    code: CODE.chenh,
    solve: solveChenh,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [sm(solveChenh, "2357", "Chữ số 2 và 3 đứng cạnh nhau, chênh 1.")]
          : [sm(solveChenh, digits(rng, rng.int(2, 5)), "Xét từng cặp chữ số liền kề.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["2357", "5", "10", "99", "13", "7"]) add(sub40, solveChenh, s);
      add(sub60, solveChenh, "1" + "0".repeat(14));
      add(sub60, solveChenh, "9".repeat(20));
      add(sub60, solveChenh, digits(rng, 12));
      let long = "";
      for (let i = 0; i < 200; i++) long += String(rng.int(0, 9));
      if (long[0] === "0") long = "1" + long.slice(1);
      add(sub60, solveChenh, long);
      let fullS = "98";
      for (let i = 0; i < 400; i++) fullS += String(rng.int(0, 9));
      add(full, solveChenh, fullS);
      add(full, solveChenh, "5".repeat(1000));
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "xep",
    sourceId: "thanh-khe",
    source: "Phường Thanh Khê",
    title: "Xếp hàng",
    fileName: "Bai3.py",
    diem: "25",
    paragraphs: [
      "Xếp học sinh mang số báo danh từ 1 đến N thành một hàng:",
      "Nhóm 1: chia hết cho 5, xếp tăng dần, đứng đầu hàng.",
      "Nhóm 2: chia hết cho 3 nhưng không chia hết cho 5, xếp giảm dần.",
      "Nhóm 3: những bạn còn lại, xếp tăng dần.",
      "Hãy cho biết số báo danh của bạn đứng ở vị trí K (tính từ 1).",
    ],
    inputFormat: "Dòng 1: N. Dòng 2: K (1 ≤ K ≤ N ≤ 10^12).",
    outputFormat: "Một số nguyên là số báo danh ở vị trí K.",
    constraints: ["N có thể tới 10^12 nên không được tạo cả hàng trong bộ nhớ."],
    sub40: "40 điểm — N ≤ 2.000, có thể mô phỏng.",
    sub60: "60 điểm — N ≤ 10^12. Đếm bằng công thức rồi tìm nhị phân.",
    idea: [
      "Số bạn nhóm 1 là N // 5.",
      "Số bạn nhóm 2 là N // 3 − N // 15.",
      "Số bạn nhóm 3 là N − N // 3 − N // 5 + N // 15.",
      "Nếu K rơi vào nhóm 1, đáp án là 5 × K.",
      "Nếu rơi vào nhóm 2 hoặc 3, tìm số nhỏ nhất x mà số lượng phần tử của nhóm đó không vượt quá x đúng bằng thứ hạng cần tìm.",
    ],
    complexity: "O(log N).",
    code: CODE.xep,
    solve: solveXep,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [sm(solveXep, "10\n4", "Hàng: 5, 10, 9, 6, 3, 1, 2, 4, 7, 8. Vị trí 4 là 6.")]
          : [sm(solveXep, "15\n1", "Vị trí 1 luôn là bội nhỏ nhất của 5, nếu N ≥ 5.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      add(sub40, solveXep, "10\n4");
      add(sub40, solveXep, "1\n1");
      add(sub40, solveXep, "5\n1");
      add(sub40, solveXep, "5\n5");
      for (let i = 0; i < 4; i++) {
        const N = rng.int(1, 2000);
        const K = rng.int(1, N);
        add(sub40, solveXep, `${N}\n${K}`);
      }
      add(sub60, solveXep, "1000000000000\n1");
      add(sub60, solveXep, "1000000000000\n1000000000000");
      for (let i = 0; i < 3; i++) {
        const N = rng.big(10n, 10n ** 12n);
        const K = rng.big(1n, N);
        add(sub60, solveXep, `${N}\n${K}`);
      }
      add(full, solveXep, "1000000000000\n200000000000");
      add(full, solveXep, `${10n ** 12n}\n${10n ** 12n / 2n}`);
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "tomau",
    sourceId: "thanh-khe",
    source: "Phường Thanh Khê",
    title: "Tô màu",
    fileName: "Bai4.py",
    diem: "15",
    paragraphs: [
      "Khang xếp các ô vuông 1×1 thành hình bậc thang: hàng 1 có 1 ô, hàng 2 có 2 ô, …, hàng n có n ô, căn trái.",
      "Em được tô vàng bằng các hình vuông 2×2 không chồng lên nhau, nằm trọn trong bậc thang. Hãy tô sao cho số ô 1×1 còn chưa tô là ít nhất, rồi in số ô chưa tô đó.",
    ],
    inputFormat: "Một số nguyên dương n (2 ≤ n ≤ 10^15).",
    outputFormat: "Số ô 1×1 chưa được tô màu.",
    constraints: ["Với n = 4, đáp án mẫu là 6."],
    sub40: "40 điểm — n ≤ 30.",
    sub60: "60 điểm — n ≤ 10^15. Cần công thức, không dựng hình.",
    idea: [
      "Tổng số ô là n(n+1)/2.",
      "Số hình 2×2 không chồng nhiều nhất là m(m+1)/2 với m = (n−1)//2.",
      "Mỗi hình 2×2 che 4 ô, nên số ô chưa tô = tổng ô − 2 × m × (m+1).",
    ],
    complexity: "O(1).",
    code: CODE.tomau,
    solve: solveToMau,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [sm(solveToMau, "4", "Bậc thang 10 ô, tô được một hình 2×2, còn 6 ô.")]
          : [sm(solveToMau, String(rng.int(2, 8)), "Đếm ô bậc thang rồi trừ phần che bởi các hình 2×2.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["2", "3", "4", "5", "6"]) add(sub40, solveToMau, s);
      for (let i = 0; i < 3; i++) add(sub40, solveToMau, String(rng.int(2, 30)));
      for (const s of ["31", "100", "1000000000000000"]) add(sub60, solveToMau, s);
      for (let i = 0; i < 3; i++) add(sub60, solveToMau, rng.big(2n, 10n ** 15n).toString());
      add(full, solveToMau, (10n ** 15n).toString());
      add(full, solveToMau, "2");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "qua",
    sourceId: "da-nang",
    source: "TP Đà Nẵng",
    title: "Chia quả",
    fileName: "BAI1-CHIAQUA.py",
    diem: "2,5",
    paragraphs: [
      "Có A kg xoài, B kg ổi và C kg mận. Hãy đóng thành nhiều túi giống hệt nhau nhất, mỗi túi cùng số kg từng loại, và không dư.",
    ],
    inputFormat: "Một dòng ba số nguyên dương A, B, C (1 ≤ A, B, C ≤ 100.000).",
    outputFormat: "Bốn số: số túi tối đa, kg xoài mỗi túi, kg ổi mỗi túi, kg mận mỗi túi.",
    constraints: ["Số túi chính là ước chung lớn nhất của A, B, C."],
    sub40: "40 điểm — mỗi số ≤ 1.000.",
    sub60: "60 điểm — mỗi số ≤ 100.000.",
    idea: [
      "Số túi tối đa là gcd(A, B, C).",
      "Mỗi túi nhận A/g kg xoài, B/g kg ổi, C/g kg mận.",
    ],
    complexity: "O(log max(A, B, C)).",
    code: CODE.qua,
    solve: solveQua,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [
              sm(solveQua, "12 8 20", "4 túi; mỗi túi 3 kg xoài, 2 kg ổi, 5 kg mận."),
              sm(solveQua, "7 5 3", "Chỉ đóng được 1 túi."),
              sm(solveQua, "100 75 50", "25 túi; mỗi túi 4, 3, 2 kg."),
            ]
          : [sm(solveQua, `${rng.int(1, 30)} ${rng.int(1, 30)} ${rng.int(1, 30)}`, "Số túi là UCLN của ba số.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["12 8 20", "7 5 3", "100 75 50", "1 1 1"]) add(sub40, solveQua, s);
      for (let i = 0; i < 3; i++) add(sub40, solveQua, `${rng.int(1, 1000)} ${rng.int(1, 1000)} ${rng.int(1, 1000)}`);
      for (let i = 0; i < 4; i++) {
        const g = rng.int(1, 500);
        add(sub60, solveQua, `${g * rng.int(1, 200)} ${g * rng.int(1, 200)} ${g * rng.int(1, 200)}`);
      }
      add(full, solveQua, "100000 100000 100000");
      add(full, solveQua, "99991 99991 1");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "kien",
    sourceId: "da-nang",
    source: "TP Đà Nẵng",
    title: "Đánh số kiện hàng",
    fileName: "BAI2-KIENHANG.py",
    diem: "2,5",
    paragraphs: [
      "Robot đánh số kiện từ 1 đến N. Mỗi chữ số in ra tốn 1 năng lượng. Biết robot đã dùng đúng K năng lượng. Hãy tìm N. Nếu K không khớp hết một số thứ tự trọn vẹn, in 0.",
    ],
    inputFormat: "Một số tự nhiên K (1 ≤ K ≤ 10^12).",
    outputFormat: "Số N, hoặc 0 nếu K không đúng một số trọn vẹn.",
    constraints: ["Kiện 1..9 tốn 1 chữ số, kiện 10..99 tốn 2 chữ số, và cứ thế."],
    sub40: "40 điểm — K ≤ 2.000, có thể cộng dần từng kiện.",
    sub60: "60 điểm — K ≤ 10^12. Nhảy theo từng nhóm cùng số chữ số.",
    idea: [
      "Nhóm d chữ số có 9 × 10^(d−1) kiện, tốn đúng d năng lượng mỗi kiện.",
      "Trừ dần cả nhóm nếu K còn đủ.",
      "Phần dư phải chia hết cho số chữ số của nhóm đang xét, nếu không in 0.",
    ],
    complexity: "O(số chữ số của N), tối đa khoảng 15 nhóm.",
    code: CODE.kien,
    solve: solveKien,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [
              sm(solveKien, "15", "Kiện 1..9 tốn 9, kiện 10..12 tốn thêm 6."),
              sm(solveKien, "10", "Sau kiện 9 còn 1 năng lượng, không đủ một kiện 2 chữ số."),
            ]
          : [sm(solveKien, String(rng.int(1, 40)), "Cộng năng lượng theo từng nhóm cùng độ dài.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["15", "10", "9", "1", "11", "189"]) add(sub40, solveKien, s);
      for (let i = 0; i < 3; i++) add(sub40, solveKien, String(rng.int(1, 2000)));
      for (const s of ["1000000000000", "189", "190", "2889"]) add(sub60, solveKien, s);
      for (let i = 0; i < 3; i++) add(sub60, solveKien, rng.big(1n, 10n ** 12n).toString());
      add(full, solveKien, (10n ** 12n).toString());
      add(full, solveKien, "9");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "mat",
    sourceId: "da-nang",
    source: "TP Đà Nẵng",
    title: "Giải mã mật thư",
    fileName: "BAI3-MATTHU.py",
    diem: "2,5",
    paragraphs: [
      "Cho xâu S gồm chữ cái thường và chữ số. Làm lần lượt ba việc:",
      "a là số tự nhiên tạo bởi mọi chữ số của S, giữ nguyên thứ tự.",
      "b là số lớn nhất chia hết cho 5, lấy bằng cách xóa bớt một số chữ số của a nhưng không đổi thứ tự phần còn lại. Nếu không có, in KHONG.",
      "T là tổng mọi số tự nhiên xuất hiện thành cụm trong S.",
    ],
    inputFormat: "Một dòng xâu S, độ dài từ 1 đến 100.000.",
    outputFormat: "Ba dòng: a, b (hoặc KHONG), T.",
    constraints: ["a và b có thể rất dài, phải xử lý như chuỗi chữ số."],
    sub40: "40 điểm — độ dài S ≤ 40.",
    sub60: "60 điểm — độ dài S đến 100.000.",
    idea: [
      "Ghép mọi chữ số để được a. Bỏ số 0 vô nghĩa ở đầu khi in.",
      "Số lớn nhất luôn là tiền tố dài nhất kết thúc bằng 0 hoặc 5, vì xóa bớt chữ số chỉ làm số ngắn hơn.",
      "T là tổng các cụm chữ số liên tiếp, không phải là a.",
    ],
    complexity: "O(|S|).",
    code: CODE.mat,
    solve: solveMat,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [sm(solveMat, "ngay21thang4nam2026", "a = 2142026, b = 21420, T = 21 + 4 + 2026.")]
          : [sm(solveMat, secret(rng, 12), "Tách chữ số để lập a, b và tổng các cụm số.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["ngay21thang4nam2026", "abc", "5", "a0b", "so10va25", "00"]) add(sub40, solveMat, s);
      for (let i = 0; i < 2; i++) add(sub40, solveMat, secret(rng, rng.int(5, 30)));
      add(sub60, solveMat, "x" + "9".repeat(50) + "a" + "5");
      add(sub60, solveMat, secret(rng, 500));
      add(sub60, solveMat, "0".repeat(5) + "5" + letters(rng, 10));
      add(full, solveMat, secret(rng, 4000));
      add(full, solveMat, "n" + "8".repeat(80) + "m" + "0");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "den",
    sourceId: "da-nang",
    source: "TP Đà Nẵng",
    title: "Màn hình ánh sáng",
    fileName: "BAI4-ANHSANG.py",
    diem: "2,5",
    paragraphs: [
      "Màn hình có m hàng và n cột, ban đầu mọi đèn màu xanh. Lần lượt làm hai thao tác:",
      "Thao tác 1: đổi màu mọi đèn ở hàng lẻ (1, 3, 5, …).",
      "Thao tác 2: đổi màu mọi đèn ở cột chẵn (2, 4, 6, …).",
      "Hãy đếm số đèn xanh và số đèn đỏ sau cả hai thao tác.",
    ],
    inputFormat: "Dòng 1: m. Dòng 2: n (1 ≤ m, n ≤ 10^9).",
    outputFormat: "Dòng 1: số đèn xanh. Dòng 2: số đèn đỏ.",
    constraints: ["m × n có thể tới 10^18."],
    sub40: "40 điểm — m, n ≤ 50.",
    sub60: "60 điểm — m, n ≤ 10^9. Đếm theo nhóm hàng lẻ/chẵn và cột lẻ/chẵn.",
    idea: [
      "Ô (hàng, cột) bị đổi màu nếu hàng lẻ, và đổi thêm lần nữa nếu cột chẵn.",
      "Đèn xanh khi bị đổi chẵn lần: hàng lẻ và cột chẵn, hoặc hàng chẵn và cột lẻ.",
      "Đèn đỏ là các ô còn lại.",
    ],
    complexity: "O(1).",
    code: CODE.den,
    solve: solveDen,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [sm(solveDen, "3\n3", "Sau hai thao tác còn 4 đèn xanh và 5 đèn đỏ.")]
          : [sm(solveDen, `${rng.int(1, 6)}\n${rng.int(1, 6)}`, "Đếm theo tính chẵn lẻ của hàng và cột.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["3\n3", "1\n1", "1\n2", "2\n2", "4\n1"]) add(sub40, solveDen, s);
      for (let i = 0; i < 3; i++) add(sub40, solveDen, `${rng.int(1, 50)}\n${rng.int(1, 50)}`);
      for (const s of ["1000000000\n1000000000", "1\n1000000000", "999999999\n2"]) add(sub60, solveDen, s);
      for (let i = 0; i < 2; i++) add(sub60, solveDen, `${rng.big(1n, 10n ** 9n)}\n${rng.big(1n, 10n ** 9n)}`);
      add(full, solveDen, "1000000000\n1000000000");
      add(full, solveDen, "1\n1");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "cot",
    sourceId: "dak-lak",
    source: "Tỉnh Đắk Lắk",
    title: "Cột Nhà Rông",
    fileName: "Bai1.py",
    diem: "20",
    paragraphs: [
      "Nhà Rông có N cột gỗ. Cột đầu cao A mét, mỗi cột sau cao hơn cột trước D mét. Tính tổng chiều cao tất cả các cột.",
    ],
    inputFormat: "Một dòng ba số nguyên N, A, D.",
    outputFormat: "Tổng chiều cao.",
    constraints: ["Full test: N ≤ 10^12, A và D ≤ 10^6. Tổng có thể rất lớn."],
    sub40: "40 điểm — N ≤ 2.000, có thể cộng dần.",
    sub60: "60 điểm — N ≤ 10^12. Dùng tổng cấp số cộng.",
    idea: [
      "Các cột là cấp số cộng: A, A+D, A+2D, …, A+(N−1)D.",
      "Tổng = N × (2A + (N−1)D) / 2.",
    ],
    complexity: "O(1).",
    code: CODE.cot,
    solve: solveCot,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [sm(solveCot, "5 2 3", "Các cột 2, 5, 8, 11, 14. Tổng 40.")]
          : [sm(solveCot, `${rng.int(1, 8)} ${rng.int(1, 5)} ${rng.int(0, 4)}`, "Cộng cấp số cộng.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      add(sub40, solveCot, "5 2 3");
      add(sub40, solveCot, "1 7 9");
      for (let i = 0; i < 3; i++) add(sub40, solveCot, `${rng.int(1, 2000)} ${rng.int(1, 100)} ${rng.int(0, 20)}`);
      add(sub60, solveCot, "1000000000000 1 1");
      add(sub60, solveCot, "1000000000000 1000000 1000000");
      for (let i = 0; i < 2; i++) {
        add(sub60, solveCot, `${rng.big(1n, 10n ** 12n)} ${rng.big(1n, 1000000n)} ${rng.big(0n, 1000000n)}`);
      }
      add(full, solveCot, "1000000000000 1000000 1000000");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "cho",
    sourceId: "dak-lak",
    source: "Tỉnh Đắk Lắk",
    title: "Phiên chợ biển",
    fileName: "Bai2.py",
    diem: "20",
    paragraphs: [
      "Bạn mua N món ở phiên chợ biển và được tặng bánh theo quy tắc:",
      "N < 3 thì được 1 chiếc; 3 ≤ N < 6 được 2 chiếc; 6 ≤ N ≤ 9 được 3 chiếc; N > 9 được 4 chiếc.",
    ],
    inputFormat: "Một số nguyên N (0 ≤ N ≤ 100).",
    outputFormat: "Số bánh được tặng.",
    constraints: ["Chú ý các mốc 3, 6, 9 và 10."],
    sub40: "40 điểm — N ≤ 20.",
    sub60: "60 điểm — đủ 0 ≤ N ≤ 100, đúng mọi mốc.",
    idea: ["Viết đủ bốn nhánh điều kiện, đúng như quy tắc của ban tổ chức."],
    complexity: "O(1).",
    code: CODE.cho,
    solve: solveCho,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [sm(solveCho, "4", "4 nằm trong khoảng từ 3 đến dưới 6, được 2 chiếc.")]
          : [sm(solveCho, String(rng.int(0, 15)), "So N với các mốc 3, 6, 9.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["0", "2", "3", "4", "5", "6", "9", "10"]) add(sub40, solveCho, s);
      for (const s of ["0", "100", "9", "8", "11"]) add(sub60, solveCho, s);
      for (let i = 0; i < 4; i++) add(sub60, solveCho, String(rng.int(0, 100)));
      add(full, solveCho, "100");
      add(full, solveCho, "0");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "dieu",
    sourceId: "dak-lak",
    source: "Tỉnh Đắk Lắk",
    title: "Lễ hội thả diều",
    fileName: "Bai3.py",
    diem: "30",
    paragraphs: [
      "Có N chiếc diều đánh số từ 1 đến N. Ban tổ chức tặng quà cho diều có số chia hết cho M. Hãy đếm số bạn nhận quà.",
    ],
    inputFormat: "Một dòng hai số nguyên N và M (1 ≤ N ≤ 10.000, 1 ≤ M ≤ 100).",
    outputFormat: "Số lượng bạn nhận quà.",
    constraints: ["Chính là số bội của M không vượt quá N."],
    sub40: "40 điểm — N ≤ 100.",
    sub60: "60 điểm — N ≤ 10.000.",
    idea: ["Số bội dương của M không vượt quá N là N // M."],
    complexity: "O(1).",
    code: CODE.dieu,
    solve: solveDieu,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [
              sm(solveDieu, "10 3", "Các số 3, 6, 9."),
              sm(solveDieu, "12 4", "Các số 4, 8, 12."),
            ]
          : [sm(solveDieu, `${rng.int(1, 30)} ${rng.int(1, 10)}`, "Đếm bội của M từ 1 đến N.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["10 3", "12 4", "1 1", "5 6", "7 1"]) add(sub40, solveDieu, s);
      add(sub60, solveDieu, "10000 1");
      add(sub60, solveDieu, "10000 100");
      add(sub60, solveDieu, "10000 7");
      for (let i = 0; i < 3; i++) add(sub60, solveDieu, `${rng.int(1, 10000)} ${rng.int(1, 100)}`);
      add(full, solveDieu, "10000 99");
      return { samples, sub40, sub60, full };
    },
  },
  {
    id: "lua",
    sourceId: "dak-lak",
    source: "Tỉnh Đắk Lắk",
    title: "Lửa trại Tây Nguyên",
    fileName: "Bai4.py",
    diem: "30",
    paragraphs: [
      "Có N khúc củi. Mỗi khúc cháy hết trong A phút và cần B que củi nhỏ để nhóm. Tính tổng số phút cháy của mọi khúc và tổng số que củi nhỏ cần dùng.",
    ],
    inputFormat: "Một dòng ba số nguyên dương N, A, B (10 ≤ N ≤ 200, 1 ≤ A, B ≤ 100).",
    outputFormat: "Hai số X và Y cách nhau một dấu cách: tổng phút cháy và tổng que nhóm lửa.",
    constraints: ["Mỗi khúc tính độc lập: X = N × A, Y = N × B."],
    sub40: "40 điểm — N ≤ 30.",
    sub60: "60 điểm — N ≤ 200.",
    idea: [
      "Đề kể chuyện xếp củi hình tam giác, nhưng dữ liệu ra chỉ phụ thuộc tổng số khúc.",
      "Tổng phút cháy là N × A. Tổng que nhóm lửa là N × B.",
    ],
    complexity: "O(1).",
    code: CODE.lua,
    solve: solveLua,
    generate(rng, mode) {
      const samples =
        mode === "goc"
          ? [
              sm(solveLua, "10 5 2", "10 × 5 = 50 phút, 10 × 2 = 20 que."),
              sm(solveLua, "15 4 3", "15 × 4 = 60 phút, 15 × 3 = 45 que."),
            ]
          : [sm(solveLua, `${rng.int(10, 20)} ${rng.int(1, 6)} ${rng.int(1, 6)}`, "Nhân N với A và N với B.")];
      const sub40: TestCase[] = [];
      const sub60: TestCase[] = [];
      const full: TestCase[] = [];
      for (const s of ["10 5 2", "15 4 3", "10 1 1", "30 100 100"]) add(sub40, solveLua, s);
      add(sub60, solveLua, "200 100 100");
      add(sub60, solveLua, "31 2 3");
      for (let i = 0; i < 3; i++) add(sub60, solveLua, `${rng.int(10, 200)} ${rng.int(1, 100)} ${rng.int(1, 100)}`);
      add(full, solveLua, "200 1 100");
      add(full, solveLua, "10 100 1");
      return { samples, sub40, sub60, full };
    },
  },
];

export function familyById(id: string): Family {
  const f = FAMILIES.find((x) => x.id === id);
  if (!f) throw new Error(`Không có bài ${id}`);
  return f;
}

export function judgeOutput(familyId: string, input: string, actual: string) {
  const f = familyById(familyId);
  const expected = f.solve(input);
  const ok = f.accept ? f.accept(input, actual) : normOut(actual) === normOut(expected);
  return { ok, expected };
}

