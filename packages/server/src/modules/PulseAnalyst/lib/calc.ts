// PulseARR B7: a small calculator for the analyst. When an answer needs a number the tools didn't return (a
// difference, a share, a growth rate), the model works it out here, so the number still comes from a tool.
// Numbers, + - * /, parentheses and unary minus only. Nothing is evaluated as code.

type Token = { t: 'num'; v: number } | { t: 'op'; v: string };

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  const s = src.replace(/,/g, '');
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t') {
      i++;
    } else if (/[0-9.]/.test(c)) {
      const m = /^\d*\.?\d+(?:e[+-]?\d+)?|^\d+\.?/i.exec(s.slice(i));
      if (!m) throw new Error(`Can't read "${s.slice(i, i + 10)}".`);
      out.push({ t: 'num', v: Number(m[0]) });
      i += m[0].length;
    } else if ('+-*/()'.includes(c)) {
      out.push({ t: 'op', v: c });
      i++;
    } else {
      throw new Error(
        `"${c}" is not allowed. Use numbers, + - * / and parentheses.`,
      );
    }
  }
  return out;
}

/** Work out an arithmetic expression like "(51000 - 47500) / 47500 * 100". */
export function calculate(expression: string): number {
  if (typeof expression !== 'string' || expression.length > 500)
    throw new Error('The expression is missing or too long.');
  const tokens = tokenize(expression);
  let pos = 0;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];

  const primary = (): number => {
    const tok = take();
    if (!tok) throw new Error('The expression ends too soon.');
    if (tok.t === 'num') return tok.v;
    if (tok.v === '(') {
      const v = sum();
      const close = take();
      if (!close || close.v !== ')') throw new Error('A ")" is missing.');
      return v;
    }
    if (tok.v === '-') return -primary();
    if (tok.v === '+') return primary();
    throw new Error(`"${tok.v}" is in the wrong place.`);
  };
  const product = (): number => {
    let v = primary();
    for (
      let tok = peek();
      tok && tok.t === 'op' && (tok.v === '*' || tok.v === '/');
      tok = peek()
    ) {
      take();
      const r = primary();
      if (tok.v === '/' && r === 0) throw new Error('Division by zero.');
      v = tok.v === '*' ? v * r : v / r;
    }
    return v;
  };
  const sum = (): number => {
    let v = product();
    for (
      let tok = peek();
      tok && tok.t === 'op' && (tok.v === '+' || tok.v === '-');
      tok = peek()
    ) {
      take();
      const r = product();
      v = tok.v === '+' ? v + r : v - r;
    }
    return v;
  };

  const v = sum();
  if (pos < tokens.length)
    throw new Error(`"${(tokens[pos] as Token).v}" is in the wrong place.`);
  if (!Number.isFinite(v)) throw new Error('The result is not a number.');
  // Drop floating point dust (0.1 + 0.2).
  return Math.round(v * 1e10) / 1e10;
}
