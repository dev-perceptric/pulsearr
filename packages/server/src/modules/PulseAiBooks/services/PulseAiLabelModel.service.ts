import Anthropic from '@anthropic-ai/sdk';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClaudeLabelModel, DEFAULT_MODEL, LabelModel } from '../lib/claude';

/** PulseARR B5: the model that labels bank lines: Claude, when an Anthropic API key is set. Tests swap in a stand-in. */
@Injectable()
export class PulseAiLabelModelService {
  private model: LabelModel | null | undefined;

  constructor(private readonly config: ConfigService) {}

  ready(): boolean {
    return !!this.config.get<string>('pulseAiBooks.apiKey');
  }

  modelName(): string {
    return this.config.get<string>('pulseAiBooks.model') || DEFAULT_MODEL;
  }

  batchSize(): number {
    return this.config.get<number>('pulseAiBooks.batchSize') || 40;
  }

  get(): LabelModel | null {
    if (this.model !== undefined) return this.model;
    const apiKey = this.config.get<string>('pulseAiBooks.apiKey');
    if (!apiKey) return null;
    const baseURL =
      this.config.get<string>('pulseAiBooks.baseUrl') ||
      'https://api.anthropic.com';
    this.model = new ClaudeLabelModel(
      new Anthropic({ apiKey, baseURL, maxRetries: 3, timeout: 120_000 }),
      this.modelName(),
    );
    return this.model;
  }
}
