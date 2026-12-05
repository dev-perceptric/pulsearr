import { registerAs } from '@nestjs/config';

const REASONING_EFFORTS = [
  'none',
  'minimal',
  'low',
  'medium',
  'high',
  'xhigh',
  'max',
];

const parseInteger = (value: string | undefined, fallback: number): number => {
  const parsed = parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parseReasoningEffort = (value: string | undefined): string => {
  return value && REASONING_EFFORTS.includes(value) ? value : 'low';
};

// PulseARR change: Claude (Anthropic) is the default provider. OpenAI still works when only OPENAI_API_KEY is set,
// or when AI_PROVIDER=openai.
export default registerAs('ai', () => {
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const requested = process.env.AI_PROVIDER?.trim().toLowerCase();
  const provider =
    requested === 'openai' || requested === 'anthropic'
      ? requested
      : anthropicKey || !openaiKey
        ? 'anthropic'
        : 'openai';
  const isAnthropic = provider === 'anthropic';
  const apiKey = isAnthropic ? anthropicKey : openaiKey;

  return {
    enabled: process.env.AI_ASSISTANT_ENABLED !== 'false' && Boolean(apiKey),
    provider,
    apiKey: apiKey || undefined,
    baseUrl:
      (isAnthropic
        ? process.env.ANTHROPIC_BASE_URL
        : process.env.OPENAI_BASE_URL
      )?.trim() || undefined,
    model:
      process.env.AI_MODEL?.trim() ||
      (isAnthropic
        ? process.env.ANTHROPIC_MODEL?.trim() || 'claude-sonnet-5-5'
        : process.env.OPENAI_MODEL?.trim() || 'gpt-6-luna'),
    reasoningEffort: parseReasoningEffort(
      process.env.AI_REASONING_EFFORT?.trim().toLowerCase(),
    ),
    maxSteps: parseInteger(process.env.AI_MAX_STEPS, 6),
    maxOutputTokens: parseInteger(process.env.AI_MAX_OUTPUT_TOKENS, 1500),
    requestTimeoutMs: parseInteger(process.env.AI_REQUEST_TIMEOUT_MS, 60000),
  };
});
