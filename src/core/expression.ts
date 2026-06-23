export class ExpressionError extends Error {}

export interface Compiled {
  evaluate: (scope: Record<string, number>) => number;
  variables: string[];
}

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'ident'; value: string }
  | { kind: 'op'; value: string }
  | { kind: 'paren'; value: '(' | ')' }
  | { kind: 'comma' };

const FUNCTIONS: Record<string, { arity: number | 'variadic'; fn: (a: number[]) => number }> = {
  min: { arity: 'variadic', fn: (a) => Math.min(...a) },
  max: { arity: 'variadic', fn: (a) => Math.max(...a) },
  abs: { arity: 1, fn: (a) => Math.abs(a[0]) },
  log: { arity: 1, fn: (a) => Math.log(a[0]) },
  exp: { arity: 1, fn: (a) => Math.exp(a[0]) },
  sqrt: { arity: 1, fn: (a) => Math.sqrt(a[0]) },
};

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (ch === ' ' || ch === '\t' || ch === '\n') { i++; continue; }
    if (ch >= '0' && ch <= '9') {
      let j = i;
      while (j < input.length && /[0-9.]/.test(input[j])) j++;
      const num = Number(input.slice(i, j));
      if (Number.isNaN(num)) throw new ExpressionError(`Invalid number near "${input.slice(i, j)}"`);
      tokens.push({ kind: 'num', value: num });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < input.length && /[a-zA-Z0-9_]/.test(input[j])) j++;
      tokens.push({ kind: 'ident', value: input.slice(i, j) });
      i = j;
      continue;
    }
    if ('+-*/^'.includes(ch)) { tokens.push({ kind: 'op', value: ch }); i++; continue; }
    if (ch === '(' || ch === ')') { tokens.push({ kind: 'paren', value: ch }); i++; continue; }
    if (ch === ',') { tokens.push({ kind: 'comma' }); i++; continue; }
    throw new ExpressionError(`Unexpected character "${ch}"`);
  }
  return tokens;
}

type Node = (scope: Record<string, number>) => number;

// Recursive descent parser producing evaluator closures.
function parse(tokens: Token[], vars: Set<string>): Node {
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseAddSub(): Node {
    let left = parseTerm();
    while (peek() && peek().kind === 'op' && ['+', '-'].includes((peek() as { value: string }).value)) {
      const op = (next() as { value: string }).value;
      const right = parseTerm();
      const l = left, r = right;
      left = op === '+' ? (s) => l(s) + r(s) : (s) => l(s) - r(s);
    }
    return left;
  }

  function parseTerm(): Node {
    let left = parsePower();
    while (peek() && peek().kind === 'op' && ['*', '/'].includes((peek() as { value: string }).value)) {
      const op = (next() as { value: string }).value;
      const right = parsePower();
      const l = left, r = right;
      left = op === '*' ? (s) => l(s) * r(s) : (s) => l(s) / r(s);
    }
    return left;
  }

  function parsePower(): Node {
    const base = parseUnary();
    if (peek() && peek().kind === 'op' && (peek() as { value: string }).value === '^') {
      next();
      const exp = parsePower(); // right associative
      return (s) => Math.pow(base(s), exp(s));
    }
    return base;
  }

  function parseUnary(): Node {
    if (peek() && peek().kind === 'op' && ['+', '-'].includes((peek() as { value: string }).value)) {
      const op = (next() as { value: string }).value;
      const operand = parseUnary();
      return op === '-' ? (s) => -operand(s) : operand;
    }
    return parsePrimary();
  }

  function parsePrimary(): Node {
    const t = peek();
    if (!t) throw new ExpressionError('Unexpected end of expression');
    if (t.kind === 'num') { next(); const v = t.value; return () => v; }
    if (t.kind === 'paren' && t.value === '(') {
      next();
      const inner = parseAddSub();
      expectParen(')');
      return inner;
    }
    if (t.kind === 'ident') {
      next();
      const name = t.value;
      if (peek() && peek().kind === 'paren' && (peek() as { value: string }).value === '(') {
        next();
        const args: Node[] = [];
        const atClose = () =>
          peek() && peek().kind === 'paren' && (peek() as { value: string }).value === ')';
        if (!atClose()) {
          args.push(parseAddSub());
          while (peek() && peek().kind === 'comma') { next(); args.push(parseAddSub()); }
        }
        expectParen(')');
        const def = FUNCTIONS[name];
        if (!def) throw new ExpressionError(`Unknown function "${name}"`);
        if (def.arity !== 'variadic' && args.length !== def.arity) {
          throw new ExpressionError(`Function "${name}" expects ${def.arity} argument(s)`);
        }
        if (def.arity === 'variadic' && args.length < 2) {
          throw new ExpressionError(`Function "${name}" expects at least 2 arguments`);
        }
        return (s) => def.fn(args.map((a) => a(s)));
      }
      vars.add(name);
      return (s) => {
        const v = s[name];
        if (v === undefined) throw new ExpressionError(`Unknown variable "${name}"`);
        return v;
      };
    }
    throw new ExpressionError('Unexpected token in expression');
  }

  function expectParen(value: ')') {
    const t = next();
    if (!t || t.kind !== 'paren' || t.value !== value) {
      throw new ExpressionError(`Expected "${value}"`);
    }
  }

  const node = parseAddSub();
  if (pos < tokens.length) throw new ExpressionError('Unexpected trailing tokens');
  return node;
}

export function compile(formula: string): Compiled {
  const trimmed = formula.trim();
  if (trimmed === '') throw new ExpressionError('Formula is empty');
  const tokens = tokenize(trimmed);
  const vars = new Set<string>();
  const node = parse(tokens, vars);
  return { evaluate: node, variables: [...vars] };
}
