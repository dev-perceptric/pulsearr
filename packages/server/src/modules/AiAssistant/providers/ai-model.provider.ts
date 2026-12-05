import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import type { LanguageModel } from 'ai';

export const AI_MODEL = Symbol('AI_MODEL');

export type AiLanguageModel = LanguageModel;

/**
 * Creates the language model from the AI config.
 * PulseARR change: Claude (Anthropic) by default, OpenAI when ai.provider is 'openai'.
 *
 * Returns null when no API key is configured; the controller/status endpoint
 * treats that as "disabled".
 */
export const aiModelProvider: Provider = {
  provide: AI_MODEL,
  inject: [ConfigService],
  useFactory: (configService: ConfigService): AiLanguageModel | null => {
    const apiKey = configService.get<string>('ai.apiKey');
    if (!apiKey) {
      return null;
    }
    const baseURL = configService.get<string>('ai.baseUrl') || undefined;
    const model = configService.get<string>('ai.model');

    if (configService.get<string>('ai.provider') === 'openai') {
      return createOpenAI({ apiKey, baseURL })(model);
    }
    return createAnthropic({ apiKey, baseURL })(model);
  },
};
