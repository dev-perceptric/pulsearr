import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PulseAnalystNotesService } from './services/PulseAnalystNotes.service';

/** PulseARR B7: the monthly "what changed" notes. (Questions go through the AI assistant, with the analyst's tools.) */
@Controller('pulse-analyst')
@ApiTags('PulseARR Analyst')
export class PulseAnalystController {
  constructor(private readonly notes: PulseAnalystNotesService) {}

  @Get('/notes')
  @ApiOperation({ summary: 'The last 24 monthly notes, newest first' })
  async list() {
    return {
      lastMonth: await this.notes.lastMonth(),
      aiOn: !!this.notes.writer(),
      notes: await this.notes.list(),
    };
  }

  @Get('/notes/:month')
  @ApiOperation({ summary: 'The note for a month (YYYY-MM), with its facts' })
  async get(@Param('month') month: string) {
    return { note: await this.notes.get(month) };
  }

  @Post('/notes/:month')
  @HttpCode(200)
  @ApiOperation({ summary: 'Write the note for a month again' })
  async write(@Param('month') month: string) {
    return { note: await this.notes.write(month) };
  }
}
