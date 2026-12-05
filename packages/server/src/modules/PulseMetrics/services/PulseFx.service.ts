// PulseARR B3: daily currency rates from the European Central Bank, stored once for every company (system database).
// The first load reads the whole history; after that the last 90 days, so a missed day fills itself in.
import { Inject, Injectable, Logger } from '@nestjs/common';
import { FxRate } from '../lib/mrr/types';
import { PulseFxRate } from '../models/PulseFxRate.model';

export const ECB_HISTORY =
  'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.xml';
export const ECB_90_DAYS =
  'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml';

/** The rates in an ECB file: <Cube time="2026-12-04"><Cube currency="USD" rate="1.0512"/>... */
export function parseEcb(xml: string): FxRate[] {
  const out: FxRate[] = [];
  const dayRe =
    /<Cube\s+time=["'](\d{4}-\d{2}-\d{2})["']\s*>([\s\S]*?)<\/Cube>/g;
  const rateRe =
    /<Cube\s+currency=["']([A-Z]{3})["']\s+rate=["']([0-9.]+)["']\s*\/>/g;
  for (const d of xml.matchAll(dayRe))
    for (const r of d[2].matchAll(rateRe))
      out.push({
        day: d[1],
        base: 'eur',
        quote: r[1].toLowerCase(),
        rate: r[2],
      });
  return out;
}

@Injectable()
export class PulseFxService {
  private readonly logger = new Logger(PulseFxService.name);
  /** Tests replace fetch. */
  public fetch: typeof fetch = (...args) => fetch(...args);

  constructor(
    @Inject(PulseFxRate.name) private readonly fxModel: typeof PulseFxRate,
  ) {}

  /** Load the ECB rates. Returns how many rows were new. */
  public async load(): Promise<number> {
    const any = await this.fxModel.query().first();
    const res = await this.fetch(any ? ECB_90_DAYS : ECB_HISTORY, {
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) throw new Error(`ECB rates: HTTP ${res.status}`);
    const rows = parseEcb(await res.text());
    if (!rows.length) throw new Error('ECB rates: the file had no rates');
    const knex = this.fxModel.knex();
    let added = 0;
    for (let i = 0; i < rows.length; i += 1000) {
      const chunk = rows.slice(i, i + 1000);
      const [r] = await knex.raw(
        `INSERT IGNORE INTO PULSE_FX_RATES (DAY, BASE, QUOTE, RATE) VALUES ${chunk.map(() => '(?, ?, ?, ?)').join(', ')}`,
        chunk.flatMap((x) => [x.day, x.base, x.quote, x.rate]),
      );
      added += Number(r?.affectedRows ?? 0);
    }
    this.logger.log(`ECB rates: ${rows.length} read, ${added} new`);
    return added;
  }

  /** Every stored rate that touches one of the currencies (the ECB's are all from EUR). */
  public async rates(currencies: string[]): Promise<FxRate[]> {
    const want = [...new Set(currencies.map((c) => c.toLowerCase()))].filter(
      (c) => c !== 'eur',
    );
    if (!want.length) return [];
    const rows = await this.fxModel
      .knex()
      .raw(
        `SELECT DATE_FORMAT(DAY, '%Y-%m-%d') AS day, BASE AS base, QUOTE AS quote, RATE AS rate FROM PULSE_FX_RATES WHERE QUOTE IN (${want.map(() => '?').join(', ')})`,
        want,
      );
    return (rows[0] as FxRate[]).map((r) => ({
      day: r.day,
      base: r.base,
      quote: r.quote,
      rate: String(r.rate),
    }));
  }
}
