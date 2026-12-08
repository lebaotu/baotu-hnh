/* Small Python subset runner for elementary contest solutions.
   Integers are arbitrary precision. A step limit rejects brute force on big subtests. */

export type RunResult = { ok: true; output: string } | { ok: false; error: string };

type Val =
  | { k: "int"; v: bigint }
  | { k: "str"; v: string }
  | { k: "bool"; v: boolean }
  | { k: "list"; v: Val[] }
  | { k: "none" }
  | { k: "native"; name: string }
  | { k: "func"; params: string[]; body: Stmt[]; env: Env }
  | { k: "bound"; obj: Val; name: string };

type Env = { vars: Map<string, Val>; parent: Env | null; func: boolean };

type Expr =
  | { k: "num"; v: bigint }
  | { k: "str"; v: string }
  | { k: "bool"; v: boolean }
  | { k: "none" }
  | { k: "name"; name: string }
  | { k: "list"; items: Expr[] }
  | { k: "unary"; op: string; expr: Expr }
  | { k: "bin"; op: string; left: Expr; right: Expr }
  | { k: "call"; fn: Expr; args: Expr[] }
  | { k: "index"; obj: Expr; index: Expr }
  | { k: "slice"; obj: Expr; start: Expr | null; end: Expr | null }
  | { k: "attr"; obj: Expr; name: string };

type Stmt =
  | { k: "assign"; names: string[]; value: Expr }
  | { k: "setindex"; obj: Expr; index: Expr; value: Expr }
  | { k: "aug"; name: string; op: string; value: Expr }
  | { k: "augindex"; obj: Expr; index: Expr; op: string; value: Expr }
  | { k: "expr"; expr: Expr }
  | { k: "if"; arms: { cond: Expr | null; body: Stmt[] }[] }
  | { k: "while"; cond: Expr; body: Stmt[] }
  | { k: "for"; name: string; iter: Expr; body: Stmt[] }
  | { k: "def"; name: string; params: string[]; body: Stmt[] }
  | { k: "return"; value: Expr | null }
  | { k: "break" }
  | { k: "continue" }
  | { k: "pass" };

class BreakSignal {}
class ContinueSignal {}
class ReturnSignal {
  constructor(public value: Val) {}
}
class PyError extends Error {}

const MAX_STEPS = 1_500_000;
const MAX_OUTPUT = 200_000;
const MAX_RANGE = 2_000_000;

type Tok = { t: string; v?: string; line: number };

const KEYWORDS = new Set([
  "if",
  "elif",
  "else",
  "for",
  "while",
  "in",
  "def",
  "return",
  "break",
  "continue",
  "pass",
  "and",
  "or",
  "not",
  "True",
  "False",
  "None",
]);

function stripComment(line: string): string {
  let q: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === "\\") {
        i++;
        continue;
      }
      if (c === q) q = null;
    } else if (c === '"' || c === "'") q = c;
    else if (c === "#") return line.slice(0, i);
  }
  return line;
}

function lexLine(content: string, line: number): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const two = new Set(["==", "!=", "<=", ">=", "//", "**", "+=", "-=", "*="]);
  while (i < content.length) {
    const c = content[i];
    if (c === " ") {
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      const q = c;
      let s = "";
      i++;
      while (i < content.length && content[i] !== q) {
        if (content[i] === "\\") {
          const n = content[i + 1];
          if (n === "n") s += "\n";
          else if (n === "t") s += "\t";
          else if (n === undefined) s += "\\";
          else s += n;
          i += 2;
        } else {
          s += content[i];
          i++;
        }
      }
      if (content[i] !== q) throw new PyError(`Dòng ${line}: chuỗi chưa đóng`);
      i++;
      out.push({ t: "str", v: s, line });
      continue;
    }
    const pair = content.slice(i, i + 2);
    if (two.has(pair)) {
      out.push({ t: pair, line });
      i += 2;
      continue;
    }
    if ("()[]:,.+-*/%<>=!".includes(c)) {
      out.push({ t: c, line });
      i++;
      continue;
    }
    if (c >= "0" && c <= "9") {
      let j = i;
      while (j < content.length && content[j] >= "0" && content[j] <= "9") j++;
      out.push({ t: "num", v: content.slice(i, j), line });
      i = j;
      continue;
    }
    if ((c >= "a" && c <= "z") || (c >= "A" && c <= "Z") || c === "_") {
      let j = i + 1;
      while (j < content.length) {
        const d = content[j];
        if (
          (d >= "a" && d <= "z") ||
          (d >= "A" && d <= "Z") ||
          (d >= "0" && d <= "9") ||
          d === "_"
        )
          j++;
        else break;
      }
      const word = content.slice(i, j);
      out.push({ t: KEYWORDS.has(word) ? word : "name", v: word, line });
      i = j;
      continue;
    }
    throw new PyError(`Dòng ${line}: ký tự không hỗ trợ '${c}'`);
  }
  return out;
}

function tokenize(src: string): Tok[] {
  const lines = src.replace(/\t/g, "    ").replace(/\r\n/g, "\n").split("\n");
  const tokens: Tok[] = [];
  const indents = [0];
  lines.forEach((raw, idx) => {
    const lineNo = idx + 1;
    const stripped = stripComment(raw);
    if (stripped.trim() === "") return;
    const indent = stripped.match(/^ */)?.[0].length ?? 0;
    if (indent > indents[indents.length - 1]) {
      indents.push(indent);
      tokens.push({ t: "INDENT", line: lineNo });
    } else {
      while (indent < indents[indents.length - 1]) {
        indents.pop();
        tokens.push({ t: "DEDENT", line: lineNo });
      }
      if (indent !== indents[indents.length - 1]) {
        throw new PyError(`Dòng ${lineNo}: thụt đầu dòng không khớp`);
      }
    }
    tokens.push(...lexLine(stripped.trim(), lineNo));
    tokens.push({ t: "NL", line: lineNo });
  });
  while (indents.length > 1) {
    indents.pop();
    tokens.push({ t: "DEDENT", line: lines.length });
  }
  tokens.push({ t: "EOF", line: lines.length });
  return tokens;
}

class Parser {
  i = 0;
  constructor(public toks: Tok[]) {}
  cur() {
    return this.toks[this.i];
  }
  at(t: string) {
    return this.cur().t === t;
  }
  eat(t: string) {
    if (this.at(t)) {
      this.i++;
      return true;
    }
    return false;
  }
  expect(t: string) {
    if (!this.eat(t)) {
      const c = this.cur();
      throw new PyError(`Dòng ${c.line}: cần '${t}' nhưng gặp '${c.t}'`);
    }
  }
  line() {
    return this.cur().line;
  }

  parse(): Stmt[] {
    const body: Stmt[] = [];
    while (!this.at("EOF")) body.push(this.stmt());
    return body;
  }

  stmt(): Stmt {
    if (this.eat("if")) return this.ifStmt();
    if (this.eat("for")) return this.forStmt();
    if (this.eat("while")) return this.whileStmt();
    if (this.eat("def")) return this.defStmt();
    if (this.eat("return")) {
      let value: Expr | null = null;
      if (!this.at("NL")) value = this.expr();
      this.expect("NL");
      return { k: "return", value };
    }
    if (this.eat("break")) {
      this.expect("NL");
      return { k: "break" };
    }
    if (this.eat("continue")) {
      this.expect("NL");
      return { k: "continue" };
    }
    if (this.eat("pass")) {
      this.expect("NL");
      return { k: "pass" };
    }
    if (this.at("elif") || this.at("else")) {
      throw new PyError(`Dòng ${this.line()}: ${this.cur().t} không khớp với if`);
    }
    if (this.at("name")) {
      const mark = this.i;
      const names = [this.cur().v as string];
      this.i++;
      let tuple = false;
      while (this.eat(",")) {
        tuple = true;
        if (!this.at("name")) throw new PyError(`Dòng ${this.line()}: cần tên biến khi gán`);
        names.push(this.cur().v as string);
        this.i++;
      }
      if (this.at("=") || tuple) {
        this.expect("=");
        const value = this.expr();
        this.expect("NL");
        return { k: "assign", names, value };
      }
      if (this.at("+=") || this.at("-=") || this.at("*=")) {
        const op = this.cur().t;
        this.i++;
        const value = this.expr();
        this.expect("NL");
        return { k: "aug", name: names[0], op, value };
      }
      this.i = mark;
    }
    const expr = this.expr();
    if (this.at("=") || this.at("+=") || this.at("-=") || this.at("*=")) {
      if (expr.k !== "index") {
        throw new PyError(`Dòng ${this.line()}: chỉ gán được cho biến hoặc phần tử a[i]`);
      }
      const op = this.cur().t;
      this.i++;
      const value = this.expr();
      this.expect("NL");
      if (op === "=") return { k: "setindex", obj: expr.obj, index: expr.index, value };
      return { k: "augindex", obj: expr.obj, index: expr.index, op, value };
    }
    this.expect("NL");
    return { k: "expr", expr };
  }

  block(): Stmt[] {
    if (!this.eat("INDENT")) {
      throw new PyError(
        `Dòng ${this.line()}: sau dấu : hãy xuống dòng và thụt vào (4 dấu cách)`,
      );
    }
    const body: Stmt[] = [];
    while (!this.at("DEDENT") && !this.at("EOF")) body.push(this.stmt());
    this.expect("DEDENT");
    if (body.length === 0) body.push({ k: "pass" });
    return body;
  }

  ifStmt(): Stmt {
    const cond = this.expr();
    this.expect(":");
    this.expect("NL");
    const arms: { cond: Expr | null; body: Stmt[] }[] = [{ cond, body: this.block() }];
    while (this.eat("elif")) {
      const c = this.expr();
      this.expect(":");
      this.expect("NL");
      arms.push({ cond: c, body: this.block() });
    }
    if (this.eat("else")) {
      this.expect(":");
      this.expect("NL");
      arms.push({ cond: null, body: this.block() });
    }
    return { k: "if", arms };
  }

  forStmt(): Stmt {
    if (!this.at("name")) throw new PyError(`Dòng ${this.line()}: for cần một biến`);
    const name = this.cur().v as string;
    this.i++;
    this.expect("in");
    const iter = this.expr();
    this.expect(":");
    this.expect("NL");
    return { k: "for", name, iter, body: this.block() };
  }

  whileStmt(): Stmt {
    const cond = this.expr();
    this.expect(":");
    this.expect("NL");
    return { k: "while", cond, body: this.block() };
  }

  defStmt(): Stmt {
    if (!this.at("name")) throw new PyError(`Dòng ${this.line()}: def cần tên hàm`);
    const name = this.cur().v as string;
    this.i++;
    this.expect("(");
    const params: string[] = [];
    if (!this.at(")")) {
      if (!this.at("name")) throw new PyError(`Dòng ${this.line()}: tham số không hợp lệ`);
      params.push(this.cur().v as string);
      this.i++;
      while (this.eat(",")) {
        if (!this.at("name")) throw new PyError(`Dòng ${this.line()}: tham số không hợp lệ`);
        params.push(this.cur().v as string);
        this.i++;
      }
    }
    this.expect(")");
    this.expect(":");
    this.expect("NL");
    return { k: "def", name, params, body: this.block() };
  }

  expr() {
    return this.or();
  }
  or(): Expr {
    let l = this.and();
    while (this.eat("or")) l = { k: "bin", op: "or", left: l, right: this.and() };
    return l;
  }
  and(): Expr {
    let l = this.not();
    while (this.eat("and")) l = { k: "bin", op: "and", left: l, right: this.not() };
    return l;
  }
  not(): Expr {
    if (this.eat("not")) {
      if (this.at("in")) return this.cmpAfterNot();
      return { k: "unary", op: "not", expr: this.not() };
    }
    return this.cmp();
  }
  cmpAfterNot(): Expr {
    throw new PyError(`Dòng ${this.line()}: viết 'x not in y', không bắt đầu bằng not in`);
  }
  cmp(): Expr {
    let l = this.add();
    if (this.at("not") && this.toks[this.i + 1]?.t === "in") {
      this.i += 2;
      return { k: "bin", op: "not in", left: l, right: this.add() };
    }
    const ops = ["==", "!=", "<=", ">=", "<", ">", "in"];
    if (ops.includes(this.cur().t)) {
      const op = this.cur().t;
      this.i++;
      l = { k: "bin", op, left: l, right: this.add() };
    }
    return l;
  }
  add(): Expr {
    let l = this.mul();
    while (this.at("+") || this.at("-")) {
      const op = this.cur().t;
      this.i++;
      l = { k: "bin", op, left: l, right: this.mul() };
    }
    return l;
  }
  mul(): Expr {
    let l = this.pow();
    while (this.at("*") || this.at("//") || this.at("%")) {
      const op = this.cur().t;
      this.i++;
      l = { k: "bin", op, left: l, right: this.pow() };
    }
    if (this.at("/")) {
      throw new PyError(`Dòng ${this.line()}: hãy dùng // để chia lấy phần nguyên`);
    }
    return l;
  }
  pow(): Expr {
    const l = this.unary();
    if (this.eat("**")) return { k: "bin", op: "**", left: l, right: this.pow() };
    return l;
  }
  unary(): Expr {
    if (this.eat("-")) return { k: "unary", op: "-", expr: this.unary() };
    if (this.eat("+")) return this.unary();
    return this.postfix();
  }
  postfix(): Expr {
    let e = this.atom();
    while (true) {
      if (this.eat("(")) {
        const args: Expr[] = [];
        if (!this.at(")")) {
          args.push(this.expr());
          while (this.eat(",")) {
            if (this.at(")")) break;
            args.push(this.expr());
          }
        }
        this.expect(")");
        e = { k: "call", fn: e, args };
      } else if (this.eat("[")) {
        if (this.eat(":")) {
          const end = this.at("]") ? null : this.expr();
          this.expect("]");
          e = { k: "slice", obj: e, start: null, end };
        } else {
          const a = this.expr();
          if (this.eat(":")) {
            const end = this.at("]") ? null : this.expr();
            this.expect("]");
            e = { k: "slice", obj: e, start: a, end };
          } else {
            this.expect("]");
            e = { k: "index", obj: e, index: a };
          }
        }
      } else if (this.eat(".")) {
        if (!this.at("name")) throw new PyError(`Dòng ${this.line()}: cần tên phương thức`);
        const name = this.cur().v as string;
        this.i++;
        e = { k: "attr", obj: e, name };
      } else break;
    }
    return e;
  }
  atom(): Expr {
    const c = this.cur();
    if (c.t === "num") {
      this.i++;
      return { k: "num", v: BigInt(c.v ?? "0") };
    }
    if (c.t === "str") {
      this.i++;
      return { k: "str", v: c.v ?? "" };
    }
    if (c.t === "True") {
      this.i++;
      return { k: "bool", v: true };
    }
    if (c.t === "False") {
      this.i++;
      return { k: "bool", v: false };
    }
    if (c.t === "None") {
      this.i++;
      return { k: "none" };
    }
    if (c.t === "name") {
      this.i++;
      return { k: "name", name: c.v as string };
    }
    if (this.eat("[")) {
      const items: Expr[] = [];
      if (!this.at("]")) {
        items.push(this.expr());
        while (this.eat(",")) {
          if (this.at("]")) break;
          items.push(this.expr());
        }
      }
      this.expect("]");
      return { k: "list", items };
    }
    if (this.eat("(")) {
      const e = this.expr();
      this.expect(")");
      return e;
    }
    throw new PyError(`Dòng ${c.line}: biểu thức không hợp lệ (gặp '${c.t}')`);
  }
}

type Ctx = { lines: string[]; ip: number; out: string; steps: number };

function tick(ctx: Ctx, n = 1) {
  ctx.steps += n;
  if (ctx.steps > MAX_STEPS) {
    throw new PyError(
      "Quá thời gian chạy. Subtest này cần thuật toán nhanh hơn — đừng lặp theo cận lớn.",
    );
  }
}

function asInt(v: Val, what = "số nguyên"): bigint {
  if (v.k === "bool") return v.v ? 1n : 0n;
  if (v.k !== "int") throw new PyError(`Cần ${what}, nhận ${v.k}`);
  return v.v;
}

function truth(v: Val): boolean {
  if (v.k === "bool") return v.v;
  if (v.k === "int") return v.v !== 0n;
  if (v.k === "str") return v.v.length > 0;
  if (v.k === "list") return v.v.length > 0;
  if (v.k === "none") return false;
  return true;
}

function pyStr(v: Val): string {
  if (v.k === "int") return v.v.toString();
  if (v.k === "str") return v.v;
  if (v.k === "bool") return v.v ? "True" : "False";
  if (v.k === "none") return "None";
  if (v.k === "list") return "[" + v.v.map(pyStr).join(", ") + "]";
  return "?";
}

function lookup(env: Env, name: string): Val {
  let e: Env | null = env;
  while (e) {
    if (e.vars.has(name)) return e.vars.get(name) as Val;
    e = e.parent;
  }
  throw new PyError(`Chưa có biến '${name}'`);
}

function assignName(env: Env, name: string, value: Val) {
  if (env.func) {
    env.vars.set(name, value);
    return;
  }
  let e: Env | null = env;
  while (e) {
    if (e.vars.has(name)) {
      e.vars.set(name, value);
      return;
    }
    if (!e.parent) {
      e.vars.set(name, value);
      return;
    }
    e = e.parent;
  }
}

function floorDiv(a: bigint, b: bigint): bigint {
  if (b === 0n) throw new PyError("Chia cho 0");
  const q = a / b;
  const r = a % b;
  if (r !== 0n && (a < 0n) !== (b < 0n)) return q - 1n;
  return q;
}

function floorMod(a: bigint, b: bigint): bigint {
  if (b === 0n) throw new PyError("Chia cho 0");
  const r = a % b;
  if (r !== 0n && (a < 0n) !== (b < 0n)) return r + b;
  return r;
}

function cmpVals(op: string, l: Val, r: Val): boolean {
  if (op === "in" || op === "not in") {
    let found = false;
    if (r.k === "str" && l.k === "str") found = r.v.includes(l.v);
    else if (r.k === "list") found = r.v.some((x) => pyEq(x, l));
    else throw new PyError("'in' chỉ dùng với chuỗi hoặc danh sách");
    return op === "in" ? found : !found;
  }
  if (l.k === "int" && r.k === "int") {
    if (op === "==") return l.v === r.v;
    if (op === "!=") return l.v !== r.v;
    if (op === "<") return l.v < r.v;
    if (op === ">") return l.v > r.v;
    if (op === "<=") return l.v <= r.v;
    if (op === ">=") return l.v >= r.v;
  }
  if (l.k === "str" && r.k === "str") {
    if (op === "==") return l.v === r.v;
    if (op === "!=") return l.v !== r.v;
    if (op === "<") return l.v < r.v;
    if (op === ">") return l.v > r.v;
    if (op === "<=") return l.v <= r.v;
    if (op === ">=") return l.v >= r.v;
  }
  if (l.k === "bool" && r.k === "bool") {
    if (op === "==") return l.v === r.v;
    if (op === "!=") return l.v !== r.v;
  }
  if ((l.k === "int" || l.k === "bool") && (r.k === "int" || r.k === "bool")) {
    return cmpVals(op, { k: "int", v: asInt(l) }, { k: "int", v: asInt(r) });
  }
  throw new PyError(`Không so sánh được hai kiểu ${l.k} và ${r.k}`);
}

function pyEq(a: Val, b: Val): boolean {
  if (a.k === "int" && b.k === "int") return a.v === b.v;
  if (a.k === "str" && b.k === "str") return a.v === b.v;
  if (a.k === "bool" && b.k === "bool") return a.v === b.v;
  if (a.k === "none" && b.k === "none") return true;
  return false;
}

function evalExpr(e: Expr, env: Env, ctx: Ctx): Val {
  tick(ctx);
  switch (e.k) {
    case "num":
      return { k: "int", v: e.v };
    case "str":
      return { k: "str", v: e.v };
    case "bool":
      return { k: "bool", v: e.v };
    case "none":
      return { k: "none" };
    case "name":
      return lookup(env, e.name);
    case "list":
      return { k: "list", v: e.items.map((x) => evalExpr(x, env, ctx)) };
    case "unary": {
      const v = evalExpr(e.expr, env, ctx);
      if (e.op === "-") return { k: "int", v: -asInt(v) };
      if (e.op === "not") return { k: "bool", v: !truth(v) };
      throw new PyError("Phép toán không hỗ trợ");
    }
    case "bin": {
      if (e.op === "and") {
        const l = evalExpr(e.left, env, ctx);
        if (!truth(l)) return { k: "bool", v: false };
        return { k: "bool", v: truth(evalExpr(e.right, env, ctx)) };
      }
      if (e.op === "or") {
        const l = evalExpr(e.left, env, ctx);
        if (truth(l)) return { k: "bool", v: true };
        return { k: "bool", v: truth(evalExpr(e.right, env, ctx)) };
      }
      const l = evalExpr(e.left, env, ctx);
      const r = evalExpr(e.right, env, ctx);
      if (["==", "!=", "<", ">", "<=", ">=", "in", "not in"].includes(e.op)) {
        return { k: "bool", v: cmpVals(e.op, l, r) };
      }
      if (e.op === "+") {
        if (l.k === "int" && r.k === "int") return { k: "int", v: l.v + r.v };
        if (l.k === "str" && r.k === "str") return { k: "str", v: l.v + r.v };
        throw new PyError("Chỉ cộng được hai số hoặc hai chuỗi");
      }
      if (e.op === "-") return { k: "int", v: asInt(l) - asInt(r) };
      if (e.op === "*") {
        if (l.k === "int" && r.k === "int") return { k: "int", v: l.v * r.v };
        if (l.k === "str" && r.k === "int") return repeatStr(l.v, r.v);
        if (l.k === "int" && r.k === "str") return repeatStr(r.v, l.v);
        throw new PyError("Phép nhân không hợp lệ");
      }
      if (e.op === "//") return { k: "int", v: floorDiv(asInt(l), asInt(r)) };
      if (e.op === "%") return { k: "int", v: floorMod(asInt(l), asInt(r)) };
      if (e.op === "**") {
        const b = asInt(l);
        const exp = asInt(r);
        if (exp < 0n || exp > 100000n) throw new PyError("Số mũ quá lớn");
        return { k: "int", v: b ** exp };
      }
      throw new PyError("Phép toán không hỗ trợ");
    }
    case "call":
      return evalCall(e, env, ctx);
    case "index":
      return indexGet(evalExpr(e.obj, env, ctx), evalExpr(e.index, env, ctx));
    case "slice":
      return sliceGet(
        evalExpr(e.obj, env, ctx),
        e.start ? evalExpr(e.start, env, ctx) : null,
        e.end ? evalExpr(e.end, env, ctx) : null,
      );
    case "attr":
      return { k: "bound", obj: evalExpr(e.obj, env, ctx), name: e.name };
    default:
      throw new PyError("Biểu thức không hỗ trợ");
  }
}

function repeatStr(s: string, n: bigint): Val {
  if (n < 0n) n = 0n;
  if (n > 200000n || s.length * Number(n) > 200000) {
    throw new PyError("Chuỗi kết quả quá dài");
  }
  return { k: "str", v: s.repeat(Number(n)) };
}

function normIndex(i: bigint, len: number): number {
  let n = i < 0n ? i + BigInt(len) : i;
  const x = Number(n);
  if (x < 0 || x >= len) throw new PyError("Chỉ số nằm ngoài phạm vi");
  return x;
}

function indexGet(obj: Val, index: Val): Val {
  if (obj.k === "str") {
    const i = normIndex(asInt(index), obj.v.length);
    return { k: "str", v: obj.v[i] };
  }
  if (obj.k === "list") {
    const i = normIndex(asInt(index), obj.v.length);
    return obj.v[i];
  }
  throw new PyError("Chỉ lấy chỉ số trên chuỗi hoặc danh sách");
}

function sliceGet(obj: Val, start: Val | null, end: Val | null): Val {
  const s0 = start ? asInt(start) : null;
  const e0 = end ? asInt(end) : null;
  const cut = (len: number) => {
    let a = s0 === null ? 0 : Number(s0 < 0n ? s0 + BigInt(len) : s0);
    let b = e0 === null ? len : Number(e0 < 0n ? e0 + BigInt(len) : e0);
    if (a < 0) a = 0;
    if (b > len) b = len;
    if (a > b) a = b;
    return [a, b] as const;
  };
  if (obj.k === "str") {
    const [a, b] = cut(obj.v.length);
    return { k: "str", v: obj.v.slice(a, b) };
  }
  if (obj.k === "list") {
    const [a, b] = cut(obj.v.length);
    return { k: "list", v: obj.v.slice(a, b) };
  }
  throw new PyError("Chỉ cắt được chuỗi hoặc danh sách");
}

function evalCall(e: Extract<Expr, { k: "call" }>, env: Env, ctx: Ctx): Val {
  const fn = evalExpr(e.fn, env, ctx);
  const args = e.args.map((a) => evalExpr(a, env, ctx));
  if (fn.k === "bound") return callMethod(fn.obj, fn.name, args, ctx);
  if (fn.k === "native") return callNative(fn.name, args, env, ctx);
  if (fn.k === "func") {
    if (args.length !== fn.params.length) {
      throw new PyError(`Hàm cần ${fn.params.length} tham số`);
    }
    const local: Env = { vars: new Map(), parent: fn.env, func: true };
    fn.params.forEach((p, i) => local.vars.set(p, args[i]));
    try {
      runBlock(fn.body, local, ctx);
    } catch (err) {
      if (err instanceof ReturnSignal) return err.value;
      throw err;
    }
    return { k: "none" };
  }
  throw new PyError("Không gọi được giá trị này");
}

function callMethod(obj: Val, name: string, args: Val[], ctx: Ctx): Val {
  tick(ctx);
  if (obj.k === "str") {
    if (name === "strip" && args.length === 0) return { k: "str", v: obj.v.trim() };
    if (name === "split") {
      if (args.length === 0) {
        const parts = obj.v.trim() === "" ? [] : obj.v.trim().split(/\s+/);
        return { k: "list", v: parts.map((p) => ({ k: "str", v: p })) };
      }
      if (args.length === 1 && args[0].k === "str") {
        const parts = obj.v.split(args[0].v);
        return { k: "list", v: parts.map((p) => ({ k: "str", v: p })) };
      }
    }
    if (name === "isdigit" && args.length === 0) {
      return { k: "bool", v: obj.v.length > 0 && /^[0-9]+$/.test(obj.v) };
    }
    if (name === "isalpha" && args.length === 0) {
      return { k: "bool", v: obj.v.length > 0 && /^[a-zA-Z]+$/.test(obj.v) };
    }
  }
  if (obj.k === "list") {
    if (name === "append" && args.length === 1) {
      obj.v.push(args[0]);
      return { k: "none" };
    }
    if (name === "pop" && args.length === 0) {
      if (obj.v.length === 0) throw new PyError("pop danh sách rỗng");
      return obj.v.pop() as Val;
    }
    if (name === "sort" && args.length === 0) {
      obj.v.sort((a, b) => {
        if (a.k === "int" && b.k === "int") return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
        const sa = pyStr(a);
        const sb = pyStr(b);
        return sa < sb ? -1 : sa > sb ? 1 : 0;
      });
      return { k: "none" };
    }
  }
  throw new PyError(`Không có phương thức '${name}'`);
}

function callNative(name: string, args: Val[], _env: Env, ctx: Ctx): Val {
  tick(ctx);
  if (name === "print") {
    const chunk = args.map(pyStr).join(" ") + "\n";
    if (ctx.out.length + chunk.length > MAX_OUTPUT) throw new PyError("In ra quá dài");
    ctx.out += chunk;
    return { k: "none" };
  }
  if (name === "input") {
    if (ctx.ip >= ctx.lines.length) throw new PyError("Hết dữ liệu vào — kiểm tra số lần gọi input()");
    return { k: "str", v: ctx.lines[ctx.ip++] };
  }
  if (name === "int") {
    if (args.length !== 1) throw new PyError("int() cần 1 tham số");
    if (args[0].k === "int") return args[0];
    if (args[0].k === "bool") return { k: "int", v: args[0].v ? 1n : 0n };
    if (args[0].k === "str") {
      const t = args[0].v.trim();
      if (!/^[+-]?\d+$/.test(t)) throw new PyError(`int() không đọc được '${args[0].v}'`);
      return { k: "int", v: BigInt(t) };
    }
    throw new PyError("int() không đổi được kiểu này");
  }
  if (name === "str") {
    if (args.length !== 1) throw new PyError("str() cần 1 tham số");
    return { k: "str", v: pyStr(args[0]) };
  }
  if (name === "abs") return { k: "int", v: asInt(args[0]) < 0n ? -asInt(args[0]) : asInt(args[0]) };
  if (name === "len") {
    if (args[0].k === "str") return { k: "int", v: BigInt(args[0].v.length) };
    if (args[0].k === "list") return { k: "int", v: BigInt(args[0].v.length) };
    throw new PyError("len() cần chuỗi hoặc danh sách");
  }
  if (name === "ord") {
    if (args[0].k !== "str" || args[0].v.length !== 1) throw new PyError("ord() cần 1 ký tự");
    return { k: "int", v: BigInt(args[0].v.charCodeAt(0)) };
  }
  if (name === "chr") {
    const n = Number(asInt(args[0]));
    if (n < 0 || n > 1114111) throw new PyError("chr() ngoài phạm vi");
    return { k: "str", v: String.fromCharCode(n) };
  }
  if (name === "range") return pyRange(args);
  if (name === "map") {
    if (args.length !== 2) throw new PyError("map() cần hàm và danh sách");
    const fn = args[0];
    const seq = args[1];
    if (seq.k !== "list") throw new PyError("map() trong phòng chấm cần danh sách (ví dụ input().split())");
    const out: Val[] = [];
    for (const item of seq.v) {
      if (fn.k === "native") out.push(callNative(fn.name, [item], _env, ctx));
      else if (fn.k === "func") {
        const local: Env = { vars: new Map(), parent: fn.env, func: true };
        local.vars.set(fn.params[0], item);
        try {
          runBlock(fn.body, local, ctx);
          out.push({ k: "none" });
        } catch (err) {
          if (err instanceof ReturnSignal) out.push(err.value);
          else throw err;
        }
      } else throw new PyError("map() cần một hàm");
    }
    return { k: "list", v: out };
  }
  if (name === "sum") {
    if (args[0].k !== "list") throw new PyError("sum() cần danh sách");
    let s = 0n;
    for (const x of args[0].v) s += asInt(x);
    return { k: "int", v: s };
  }
  if (name === "min" || name === "max") {
    let items: Val[] = [];
    if (args.length === 1 && args[0].k === "list") items = args[0].v;
    else items = args;
    if (items.length === 0) throw new PyError(`${name}() rỗng`);
    let best = items[0];
    for (const it of items.slice(1)) {
      const less = cmpVals("<", it, best);
      if (name === "min" ? less : !less && !pyEq(it, best)) best = it;
    }
    return best;
  }
  if (name === "sorted") {
    if (args[0].k !== "list") throw new PyError("sorted() cần danh sách");
    const copy = args[0].v.slice();
    copy.sort((a, b) => {
      if (a.k === "int" && b.k === "int") return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
      const sa = pyStr(a);
      const sb = pyStr(b);
      return sa < sb ? -1 : sa > sb ? 1 : 0;
    });
    return { k: "list", v: copy };
  }
  throw new PyError(`Không có hàm '${name}'`);
}

function pyRange(args: Val[]): Val {
  let start = 0n;
  let stop = 0n;
  let step = 1n;
  if (args.length === 1) stop = asInt(args[0]);
  else if (args.length === 2) {
    start = asInt(args[0]);
    stop = asInt(args[1]);
  } else if (args.length === 3) {
    start = asInt(args[0]);
    stop = asInt(args[1]);
    step = asInt(args[2]);
  } else throw new PyError("range() cần 1 đến 3 tham số");
  if (step === 0n) throw new PyError("range() bước bằng 0");
  let cnt = 0n;
  if (step > 0n && stop > start) cnt = (stop - start + step - 1n) / step;
  if (step < 0n && stop < start) cnt = (start - stop + (-step) - 1n) / -step;
  if (cnt > BigInt(MAX_RANGE)) {
    throw new PyError("range quá lớn. Hãy tìm công thức thay vì lặp tới cận 10^12.");
  }
  const out: Val[] = [];
  if (step > 0n) {
    for (let i = start; i < stop; i += step) out.push({ k: "int", v: i });
  } else {
    for (let i = start; i > stop; i += step) out.push({ k: "int", v: i });
  }
  return { k: "list", v: out };
}

function runBlock(body: Stmt[], env: Env, ctx: Ctx) {
  for (const s of body) runStmt(s, env, ctx);
}

function runStmt(s: Stmt, env: Env, ctx: Ctx) {
  tick(ctx);
  switch (s.k) {
    case "pass":
      return;
    case "break":
      throw new BreakSignal();
    case "continue":
      throw new ContinueSignal();
    case "return":
      throw new ReturnSignal(s.value ? evalExpr(s.value, env, ctx) : { k: "none" });
    case "expr":
      evalExpr(s.expr, env, ctx);
      return;
    case "assign": {
      const value = evalExpr(s.value, env, ctx);
      if (s.names.length === 1) {
        assignName(env, s.names[0], value);
        return;
      }
      if (value.k !== "list" || value.v.length !== s.names.length) {
        throw new PyError("Gán nhiều biến cần danh sách đúng số phần tử");
      }
      s.names.forEach((n, i) => assignName(env, n, value.v[i]));
      return;
    }
    case "aug": {
      const cur = lookup(env, s.name);
      const rhs = evalExpr(s.value, env, ctx);
      assignName(env, s.name, applyAug(s.op, cur, rhs));
      return;
    }
    case "setindex": {
      const obj = evalExpr(s.obj, env, ctx);
      const index = evalExpr(s.index, env, ctx);
      const value = evalExpr(s.value, env, ctx);
      indexSet(obj, index, value);
      return;
    }
    case "augindex": {
      const obj = evalExpr(s.obj, env, ctx);
      const index = evalExpr(s.index, env, ctx);
      const rhs = evalExpr(s.value, env, ctx);
      const cur = indexGet(obj, index);
      indexSet(obj, index, applyAug(s.op, cur, rhs));
      return;
    }
    case "if":
      for (const arm of s.arms) {
        if (arm.cond === null || truth(evalExpr(arm.cond, env, ctx))) {
          runBlock(arm.body, env, ctx);
          break;
        }
      }
      return;
    case "while":
      while (truth(evalExpr(s.cond, env, ctx))) {
        try {
          runBlock(s.body, env, ctx);
        } catch (err) {
          if (err instanceof ContinueSignal) continue;
          if (err instanceof BreakSignal) break;
          throw err;
        }
      }
      return;
    case "for": {
      const iter = evalExpr(s.iter, env, ctx);
      let seq: Val[] = [];
      if (iter.k === "list") seq = iter.v.slice();
      else if (iter.k === "str") seq = [...iter.v].map((ch) => ({ k: "str", v: ch }));
      else throw new PyError("for chỉ duyệt được danh sách, chuỗi hoặc range");
      for (const item of seq) {
        assignName(env, s.name, item);
        try {
          runBlock(s.body, env, ctx);
        } catch (err) {
          if (err instanceof ContinueSignal) continue;
          if (err instanceof BreakSignal) break;
          throw err;
        }
      }
      return;
    }
    case "def":
      assignName(env, s.name, { k: "func", params: s.params, body: s.body, env });
      return;
    default:
      return;
  }
}

function applyAug(op: string, cur: Val, rhs: Val): Val {
  if (op === "+=") {
    if (cur.k === "int" && rhs.k === "int") return { k: "int", v: cur.v + rhs.v };
    if (cur.k === "str" && rhs.k === "str") return { k: "str", v: cur.v + rhs.v };
    throw new PyError("+= không hợp lệ");
  }
  if (op === "-=") return { k: "int", v: asInt(cur) - asInt(rhs) };
  if (op === "*=") {
    if (cur.k === "int" && rhs.k === "int") return { k: "int", v: cur.v * rhs.v };
    if (cur.k === "str" && rhs.k === "int") return repeatStr(cur.v, rhs.v);
    throw new PyError("*= không hợp lệ");
  }
  throw new PyError("Phép gán không hỗ trợ");
}

function indexSet(obj: Val, index: Val, value: Val) {
  if (obj.k !== "list") throw new PyError("Chỉ gán chỉ số trên danh sách");
  const i = normIndex(asInt(index), obj.v.length);
  obj.v[i] = value;
}

function makeGlobal(): Env {
  const env: Env = { vars: new Map(), parent: null, func: false };
  for (const name of ["print", "input", "int", "str", "abs", "len", "ord", "chr", "range", "map", "sum", "min", "max", "sorted"]) {
    env.vars.set(name, { k: "native", name });
  }
  env.vars.set("True", { k: "bool", v: true });
  env.vars.set("False", { k: "bool", v: false });
  return env;
}

export function compilePython(source: string): Stmt[] {
  const toks = tokenize(source);
  return new Parser(toks).parse();
}

export function runPython(source: string, input: string): RunResult {
  try {
    const program = compilePython(source);
    const text = input.replace(/\r\n/g, "\n").replace(/\n$/, "");
    const ctx: Ctx = {
      lines: text === "" ? [] : text.split("\n"),
      ip: 0,
      out: "",
      steps: 0,
    };
    runBlock(program, makeGlobal(), ctx);
    return { ok: true, output: ctx.out };
  } catch (err) {
    if (err instanceof PyError) return { ok: false, error: err.message };
    if (err instanceof Error) return { ok: false, error: err.message };
    return { ok: false, error: "Lỗi không xác định" };
  }
}
