// PulseARR B5: one call to Claude for one batch of bank lines.
import Anthropic from '@anthropic-ai/sdk';
import { OUTPUT_SCHEMA } from './prompt';

export interface LabelCall {
  json: unknown;
  usage: {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
  };
}

/** What labels a batch. The real one calls Claude; tests use a stand-in. */
export interface LabelModel {
  readonly name: string;
  label(system: string, user: string): Promise<LabelCall>;
}

export class LabelModelError extends Error {}

export const DEFAULT_MODEL = 'claude-haiku-5-5';

export class ClaudeLabelModel implements LabelModel {
  constructor(
    private readonly client: Anthropic,
    readonly name: string = DEFAULT_MODEL,
  ) {}

  async label(system: string, user: string): Promise<LabelCall> {
    const res = await this.client.messages.create({
      model: this.name,
      max_tokens: 8000,
      // The instructions, chart of accounts and past labels are the same for every batch: cache them.
      system: [
        { type: 'text', text: system, cache_control: { type: 'ephemeral' } },
      ],
      messages: [{ role: 'user', content: user }],
      output_config: {
        effort: 'low',
        format: {
          type: 'json_schema',
          schema: OUTPUT_SCHEMA as unknown as Record<string, unknown>,
        },
      },
    });
    if (res.stop_reason === 'refusal')
      throw new LabelModelError('Claude declined to label this batch.');
    if (res.stop_reason === 'max_tokens')
      throw new LabelModelError('The answer was cut off.');
    const text = res.content
      .map((b) => (b.type === 'text' ? b.text : ''))
      .join('');
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new LabelModelError('The answer was not JSON.');
    }
    return {
      json,
      usage: {
        input: res.usage.input_tokens ?? 0,
        output: res.usage.output_tokens ?? 0,
        cacheRead: res.usage.cache_read_input_tokens ?? 0,
        cacheWrite: res.usage.cache_creation_input_tokens ?? 0,
      },
    };
  }
}
