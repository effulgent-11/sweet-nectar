/**
 * The small expression language used by `calculator` and `plot` widgets.
 *
 * Grammar: numbers, input ids, `+ - * / ^ ( )`, unary minus, commas inside calls, and the
 * functions `min max abs sqrt log log2 exp round floor ceil` (`log` is the natural log).
 * `^` is right-associative and binds tighter than unary minus, so `-2^2` is -4.
 * No other syntax is accepted, so an expression can never run arbitrary code.
 */

export type Expr =
  | { t: 'num'; v: number }
  | { t: 'var'; name: string }
  | { t: 'neg'; e: Expr }
  | { t: 'bin'; op: '+' | '-' | '*' | '/' | '^'; a: Expr; b: Expr }
  | { t: 'call'; fn: FnName; args: Expr[] };

const FNS = {
  min: { arity: [1, Infinity], f: (...a: number[]) => Math.min(...a) },
  max: { arity: [1, Infinity], f: (...a: number[]) => Math.max(...a) },
  abs: { arity: [1, 1], f: (a: number) => Math.abs(a) },
  sqrt: { arity: [1, 1], f: (a: number) => Math.sqrt(a) },
  log: { arity: [1, 1], f: (a: number) => Math.log(a) },
  log2: { arity: [1, 1], f: (a: number) => Math.log2(a) },
  exp: { arity: [1, 1], f: (a: number) => Math.exp(a) },
  round: { arity: [1, 1], f: (a: number) => Math.round(a) },
  floor: { arity: [1, 1], f: (a: number) => Math.floor(a) },
  ceil: { arity: [1, 1], f: (a: number) => Math.ceil(a) },
} as const satisfies Record<string, { arity: [number, number]; f: (...a: number[]) => number }>;
export type FnName = keyof typeof FNS;
export const EXPR_FUNCTIONS = Object.keys(FNS) as FnName[];

type Tok = { k: 'num'; v: number } | { k: 'id'; v: string } | { k: 'op'; v: string };

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (/\s/.test(c)) {
      i++;
    } else if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(src.slice(i));
      if (!m) throw new Error(`bad number at ${i}`);
      out.push({ k: 'num', v: Number(m[0]) });
      i += m[0].length;
    } else if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!;
      out.push({ k: 'id', v: m[0] });
      i += m[0].length;
    } else if ('+-*/^(),'.includes(c)) {
      out.push({ k: 'op', v: c });
      i++;
    } else {
      throw new Error(`unexpected character "${c}" at ${i}`);
    }
  }
  return out;
}

/** Parses an expression. Throws with a readable message when it is not valid. */
export function parseExpr(src: string): Expr {
  const toks = lex(src);
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => peek()?.k === 'op' && peek()!.v === v;
  const expectOp = (v: string) => {
    if (!isOp(v)) throw new Error(`expected "${v}"`);
    p++;
  };

  function sum(): Expr {
    let a = product();
    while (isOp('+') || isOp('-')) {
      const op = toks[p++]!.v as '+' | '-';
      a = { t: 'bin', op, a, b: product() };
    }
    return a;
  }
  function product(): Expr {
    let a = unary();
    while (isOp('*') || isOp('/')) {
      const op = toks[p++]!.v as '*' | '/';
      a = { t: 'bin', op, a, b: unary() };
    }
    return a;
  }
  function unary(): Expr {
    if (isOp('-')) {
      p++;
      return { t: 'neg', e: unary() };
    }
    if (isOp('+')) {
      p++;
      return unary();
    }
    return power();
  }
  function power(): Expr {
    const base = atom();
    if (isOp('^')) {
      p++;
      return { t: 'bin', op: '^', a: base, b: unary() };
    }
    return base;
  }
  function atom(): Expr {
    const tk = peek();
    if (!tk) throw new Error('unexpected end of expression');
    if (tk.k === 'num') {
      p++;
      return { t: 'num', v: tk.v };
    }
    if (tk.k === 'id') {
      p++;
      if (isOp('(')) {
        if (!(tk.v in FNS)) throw new Error(`unknown function "${tk.v}"`);
        p++;
        const args: Expr[] = [];
        if (!isOp(')')) {
          args.push(sum());
          while (isOp(',')) {
            p++;
            args.push(sum());
          }
        }
        expectOp(')');
        const fn = tk.v as FnName;
        const [lo, hi] = FNS[fn].arity;
        if (args.length < lo || args.length > hi) throw new Error(`${fn} takes ${lo === hi ? lo : `${lo}+`} argument(s)`);
        return { t: 'call', fn, args };
      }
      if (tk.v in FNS) throw new Error(`function "${tk.v}" needs parentheses`);
      return { t: 'var', name: tk.v };
    }
    if (tk.v === '(') {
      p++;
      const e = sum();
      expectOp(')');
      return e;
    }
    throw new Error(`unexpected "${tk.v}"`);
  }

  const e = sum();
  if (p !== toks.length) throw new Error(`unexpected "${toks[p]!.v}" after the expression`);
  return e;
}

/** Variable names an expression reads. */
export function exprVariables(e: Expr, into = new Set<string>()): Set<string> {
  switch (e.t) {
    case 'var':
      into.add(e.name);
      break;
    case 'neg':
      exprVariables(e.e, into);
      break;
    case 'bin':
      exprVariables(e.a, into);
      exprVariables(e.b, into);
      break;
    case 'call':
      e.args.forEach((a) => exprVariables(a, into));
      break;
  }
  return into;
}

export function evalExpr(e: Expr, vars: Record<string, number>): number {
  switch (e.t) {
    case 'num':
      return e.v;
    case 'var': {
      const v = vars[e.name];
      if (v === undefined) throw new Error(`unknown input "${e.name}"`);
      return v;
    }
    case 'neg':
      return -evalExpr(e.e, vars);
    case 'bin': {
      const a = evalExpr(e.a, vars);
      const b = evalExpr(e.b, vars);
      switch (e.op) {
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '/':
          return a / b;
        case '^':
          return Math.pow(a, b);
      }
      throw new Error('unknown operator');
    }
    case 'call': {
      const f = FNS[e.fn].f as (...a: number[]) => number;
      return f(...e.args.map((a) => evalExpr(a, vars)));
    }
  }
}

export const evaluate = (src: string, vars: Record<string, number>) => evalExpr(parseExpr(src), vars);
