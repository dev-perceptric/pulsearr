// PulseARR B7: the monthly "what changed" note. The numbers and the top three reasons are worked out by queries
// (PulseAnalystData + lib/changes.ts). Claude writes them up in plain words, and every number in its note is checked
// against the facts. A note that fails the check twice is replaced by one written from the facts without AI.
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateText, type ModelMessage } from 'ai';
import {
  AI_MODEL,
  AiLanguageModel,
} from '@/modules/AiAssistant/providers/ai-model.provider';
import { isMonth } from '@/modules/PulseClose/lib/period';
import { MonthFacts, plainNote } from '../lib/changes';
import { checkNumbers, collectNumbers } from '../lib/numbers';
import { NOTE_SYSTEM, noteRetry, noteUser } from '../lib/prompt';
import { PulseAnalystDataService } from './PulseAnalystData.service';

const TABLE = 'PULSE_ANALYST_NOTES';

const now = () => new Date().toISOString().slice(0, 23).replace('T', ' ');

export interface AnalystNote {
  month: string;
  note: string;
  source: 'claude' | 'plain';
  model: string | null;
  facts: MonthFacts;
  checked: number;
  unverified: string[];
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Writes notes with Claude. Swapped for a stand-in in tests. */
export interface NoteWriter {
  name: string;
  write(system: string, messages: ModelMessage[]): Promise<string>;
}

@Injectable()
export class PulseAnalystNotesService {
  private readonly logger = new Logger(PulseAnalystNotesService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly data: PulseAnalystDataService,
    @Inject(AI_MODEL) private readonly model: AiLanguageModel | null,
  ) {}

  /** Claude, when the AI assistant is set up on the server; otherwise null and notes are written without AI. */
  writer(): NoteWriter | null {
    if (!this.model || this.config.get<boolean>('ai.enabled') !== true)
      return null;
    const model = this.model;
    return {
      name: this.config.get<string>('ai.model') || 'claude',
      write: async (system, messages) => {
        const r = await generateText({
          model,
          system,
          messages,
          maxOutputTokens: 1200,
          timeout: 60_000,
        });
        return r.text.trim();
      },
    };
  }

  private async rows<T = Record<string, any>>(
    sql: string,
    args: unknown[] = [],
  ) {
    const out = (await this.data.knex().raw(sql, args))[0];
    // Column names come back in upper case from the tenant connection.
    return (Array.isArray(out) ? out : []).map((r: Record<string, any>) =>
      Object.fromEntries(
        Object.entries(r).map(([k, v]) => [k.toLowerCase(), v]),
      ),
    ) as T[];
  }

  private toNote(r: Record<string, any>): AnalystNote {
    return {
      month: r.month,
      note: r.note,
      source: r.source,
      model: r.model ?? null,
      facts: JSON.parse(r.facts),
      checked: Number(r.checked),
      unverified: r.unverified ? JSON.parse(r.unverified) : [],
      error: r.error ?? null,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  async list(): Promise<Omit<AnalystNote, 'facts'>[]> {
    const list = await this.rows(
      `SELECT month, note, source, model, checked, unverified, error, '{}' AS facts, created_at, updated_at
         FROM ${TABLE} ORDER BY month DESC LIMIT 24`,
    );
    return list.map((r) => {
      const { facts: _facts, ...rest } = this.toNote(r);
      return rest;
    });
  }

  async get(month: string): Promise<AnalystNote | null> {
    const [r] = await this.rows(`SELECT * FROM ${TABLE} WHERE month = ?`, [
      month,
    ]);
    return r ? this.toNote(r) : null;
  }

  /** The month the note is for by default: the month before this one. */
  async lastMonth(): Promise<string> {
    const m = await this.data.thisMonth();
    const [y, mo] = m.split('-').map(Number);
    const t = y * 12 + (mo - 1) - 1;
    return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
  }

  /** Ask Claude for the note; check its numbers; one more try with the numbers that failed; else the plain note. */
  async compose(
    facts: MonthFacts,
    writer: NoteWriter | null,
  ): Promise<
    Pick<
      AnalystNote,
      'note' | 'source' | 'model' | 'checked' | 'unverified' | 'error'
    >
  > {
    const known = collectNumbers(facts);
    const plain = (error: string | null, unverified: string[] = []) => {
      const note = plainNote(facts);
      return {
        note,
        source: 'plain' as const,
        model: writer?.name ?? null,
        checked: checkNumbers(note, known).checked,
        unverified,
        error,
      };
    };
    if (!writer) return plain(null);
    const messages: ModelMessage[] = [
      { role: 'user', content: noteUser(facts) },
    ];
    let lastUnverified: string[] = [];
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        const text = await writer.write(NOTE_SYSTEM, messages);
        const check = checkNumbers(text, known);
        if (text && !check.unverified.length)
          return {
            note: text,
            source: 'claude',
            model: writer.name,
            checked: check.checked,
            unverified: [],
            error: null,
          };
        lastUnverified = check.unverified;
        messages.push({ role: 'assistant', content: text || '(empty)' });
        messages.push({ role: 'user', content: noteRetry(check.unverified) });
      }
      return plain(
        `Claude's note had numbers that are not in the books (${lastUnverified.join(', ')}), so this note was written from the numbers alone.`,
        lastUnverified,
      );
    } catch (e) {
      const message = (e as Error).message || String(e);
      this.logger.warn(`note: ${message}`);
      return plain(
        `Claude could not be asked (${message.slice(0, 200)}). This note was written from the numbers alone.`,
      );
    }
  }

  /** Write (or write again) the note for a month that has ended. */
  async write(month: string): Promise<AnalystNote> {
    if (!isMonth(month))
      throw new BadRequestException('A month looks like 2026-11.');
    if (month >= (await this.data.thisMonth()))
      throw new BadRequestException(
        'A note is written once the month is over.',
      );
    const facts = await this.data.facts(month);
    const n = await this.compose(facts, this.writer());
    const at = now();
    await this.rows(
      `INSERT INTO ${TABLE} (month, note, source, model, facts, checked, unverified, error, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE note = VALUES(note), source = VALUES(source), model = VALUES(model), facts = VALUES(facts),
         checked = VALUES(checked), unverified = VALUES(unverified), error = VALUES(error), updated_at = VALUES(updated_at)`,
      [
        month,
        n.note,
        n.source,
        n.model,
        JSON.stringify(facts),
        n.checked,
        n.unverified.length ? JSON.stringify(n.unverified) : null,
        n.error ? n.error.slice(0, 500) : null,
        at,
        at,
      ],
    );
    return (await this.get(month))!;
  }
}
