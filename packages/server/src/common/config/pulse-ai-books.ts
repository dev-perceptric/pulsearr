import { registerAs } from '@nestjs/config';

// PulseARR B5: AI bookkeeping (modules/PulseAiBooks). Bank lines the bank rules miss are labeled by Claude Haiku.
export default registerAs('pulseAiBooks', () => ({
  /** The Anthropic API key. Without it the feature shows as not ready. */
  apiKey: process.env.ANTHROPIC_API_KEY?.trim() || '',
  /** Where the Claude API is. Leave empty for the normal address. */
  baseUrl: process.env.PULSE_AI_BOOKS_BASE_URL?.trim() || '',
  model: process.env.PULSE_AI_BOOKS_MODEL?.trim() || 'claude-haiku-5-5',
  /** Bank lines in one call to Claude. */
  batchSize: Math.min(
    100,
    Math.max(5, parseInt(process.env.PULSE_AI_BOOKS_BATCH ?? '', 10) || 40),
  ),
}));
