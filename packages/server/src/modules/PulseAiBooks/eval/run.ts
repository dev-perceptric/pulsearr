// PulseARR B5: the accuracy test. Labels the 2,000 test lines (eval/dataset.ts) with the same prompt, answer checks
// and bar as the app, then counts how many got the right account and checks that no line below the bar was posted.
//
// Run it (it calls Claude: about 50 calls with Haiku):
//   ANTHROPIC_API_KEY=... pnpm --filter @bigcapital/server exec ts-node -T src/modules/PulseAiBooks/eval/run.ts
// Options: --model claude-haiku-5-5  --threshold 0.9  --batch 40  --concurrency 4  --limit 2000  --out <file.json>
import Anthropic from '@anthropic-ai/sdk';
import { mkdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { directionOf, transactionTypeFor } from '../lib/accounts';
import { ClaudeLabelModel, DEFAULT_MODEL, LabelModel } from '../lib/claude';
import {
  Suggestion,
  groupPastLabels,
  historyOf,
  passesBar,
  readAnswer,
  systemPrompt,
  userPrompt,
} from '../lib/prompt';
import { EvalDataset, EvalLine, buildDataset } from './dataset';

export interface EvalOptions {
  threshold: number;
  batch: number;
  concurrency: number;
  limit?: number;
  onBatch?: (done: number, total: number) => void;
}

interface Scored {
  line: EvalLine;
  suggestion: Suggestion;
  right: boolean;
  posted: boolean;
}

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);

/** Label the test set and score it. */
export async function evaluate(
  model: LabelModel,
  data: EvalDataset,
  opts: EvalOptions,
) {
  const lines = data.lines.slice(0, opts.limit ?? data.lines.length);
  const past = groupPastLabels(data.history, 400);
  const history = historyOf(past);
  const system = systemPrompt(data.accounts, past);
  const byId = new Map(data.accounts.map((a) => [a.id, a]));
  const batches: EvalLine[][] = [];
  for (let i = 0; i < lines.length; i += opts.batch)
    batches.push(lines.slice(i, i + opts.batch));

  const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  const errors: string[] = [];
  const scored: Scored[] = [];
  let done = 0;

  const runBatch = async (batch: EvalLine[]) => {
    let suggestions: Suggestion[];
    try {
      const call = await model.label(system, userPrompt(batch));
      usage.input += call.usage.input;
      usage.output += call.usage.output;
      usage.cacheRead += call.usage.cacheRead;
      usage.cacheWrite += call.usage.cacheWrite;
      suggestions = readAnswer(call.json, batch, data.accounts, history);
    } catch (e) {
      errors.push((e as Error).message);
      // A batch Claude could not label waits for review: nothing posted, and it counts as wrong.
      suggestions = batch.map((l) => ({
        lineId: l.id,
        accountId: null,
        vendor: '',
        modelConfidence: 0,
        confidence: 0,
        note: 'failed',
      }));
    }
    batch.forEach((line, i) => {
      const s = suggestions[i];
      const account = s.accountId ? byId.get(s.accountId) : undefined;
      const type = account
        ? transactionTypeFor(directionOf(line.amount), account.type)
        : null;
      scored.push({
        line,
        suggestion: s,
        right: s.accountId === line.accountId,
        posted: passesBar(s, type, {
          autoLabel: true,
          threshold: opts.threshold,
        }),
      });
    });
    done += 1;
    opts.onBatch?.(done, batches.length);
  };

  // The first call writes the cache; the rest read it.
  if (batches.length) await runBatch(batches[0]);
  const rest = batches.slice(1);
  await Promise.all(
    Array.from({ length: Math.max(1, opts.concurrency) }, async () => {
      for (let b = rest.shift(); b; b = rest.shift()) await runBatch(b);
    }),
  );
  scored.sort((a, b) => a.line.id - b.line.id);
  return score(scored, opts.threshold, usage, errors, model.name, data);
}

export function score(
  scored: Scored[],
  threshold: number,
  usage: {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
  },
  errors: string[],
  modelName: string,
  data: EvalDataset,
) {
  const total = scored.length;
  const right = scored.filter((s) => s.right).length;
  const known = scored.filter((s) => s.line.known);
  const unknown = scored.filter((s) => !s.line.known);
  const posted = scored.filter((s) => s.posted);
  const postedBelowBar = posted.filter(
    (s) => s.suggestion.confidence < threshold,
  ).length;
  const bars = [0.8, 0.85, 0.9, 0.95].map((t) => {
    const above = scored.filter(
      (s) => s.suggestion.accountId != null && s.suggestion.confidence >= t,
    );
    return {
      bar: t,
      labeled_on_its_own_pct: pct(above.length, total),
      right_pct: pct(above.filter((s) => s.right).length, above.length),
    };
  });
  const name = (id: number | null) =>
    id == null
      ? '(none)'
      : (data.accounts.find((a) => a.id === id)?.name ?? String(id));
  const mistakes = new Map<string, { count: number; examples: string[] }>();
  for (const s of scored.filter((x) => !x.right)) {
    const k = `${name(s.line.accountId)} → ${name(s.suggestion.accountId)}`;
    const m = mistakes.get(k) ?? { count: 0, examples: [] };
    m.count += 1;
    if (m.examples.length < 3) m.examples.push(s.line.description);
    mistakes.set(k, m);
  }
  return {
    model: modelName,
    seed: data.seed,
    threshold,
    lines: total,
    right,
    accuracy_pct: pct(right, total),
    known_vendors: {
      lines: known.length,
      accuracy_pct: pct(known.filter((s) => s.right).length, known.length),
    },
    new_vendors: {
      lines: unknown.length,
      accuracy_pct: pct(unknown.filter((s) => s.right).length, unknown.length),
    },
    labeled_on_its_own: {
      lines: posted.length,
      right_pct: pct(posted.filter((s) => s.right).length, posted.length),
    },
    waiting_for_review: total - posted.length,
    posted_below_bar: postedBelowBar,
    bars,
    failed_batches: errors.length,
    errors: [...new Set(errors)].slice(0, 5),
    usage,
    top_mistakes: [...mistakes.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 15)
      .map(([k, m]) => ({ mistake: k, ...m })),
    passed:
      pct(right, total) >= 85 && postedBelowBar === 0 && errors.length === 0,
  };
}

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

async function main() {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    console.error('Set ANTHROPIC_API_KEY to run the accuracy test.');
    process.exit(1);
  }
  const modelName = arg(
    'model',
    process.env.PULSE_AI_BOOKS_MODEL || DEFAULT_MODEL,
  );
  const threshold = Number(arg('threshold', '0.9'));
  const limit = Number(arg('limit', '2000'));
  const out = arg(
    'out',
    join(
      __dirname,
      'results',
      `${modelName}-${new Date().toISOString().slice(0, 10)}.json`,
    ),
  );
  // The normal Claude API address, unless one is set for PulseARR (some machines point ANTHROPIC_BASE_URL elsewhere).
  const client = new Anthropic({
    apiKey,
    baseURL: process.env.PULSE_AI_BOOKS_BASE_URL || 'https://api.anthropic.com',
    maxRetries: 4,
    timeout: 180_000,
  });
  const started = Date.now();
  const report = await evaluate(
    new ClaudeLabelModel(client, modelName),
    buildDataset(),
    {
      threshold,
      batch: Number(arg('batch', '40')),
      concurrency: Number(arg('concurrency', '4')),
      limit,
      onBatch: (d, t) => process.stdout.write(`\r${d}/${t} batches`),
    },
  );
  process.stdout.write('\n');
  const full = {
    ...report,
    seconds: Math.round((Date.now() - started) / 1000),
    ran_at: new Date().toISOString(),
  };
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(full, null, 2) + '\n');
  console.log(
    `${report.model}: ${report.right}/${report.lines} right (${report.accuracy_pct}%). ` +
      `Labeled on their own at ${Math.round(threshold * 100)}%: ${report.labeled_on_its_own.lines} ` +
      `(${report.labeled_on_its_own.right_pct}% right). Waiting for review: ${report.waiting_for_review}. ` +
      `Posted below the bar: ${report.posted_below_bar}. Failed batches: ${report.failed_batches}.`,
  );
  console.log(report.passed ? 'PASSED' : 'NOT PASSED');
  console.log(`Report: ${out}`);
  process.exit(report.passed ? 0 : 2);
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
