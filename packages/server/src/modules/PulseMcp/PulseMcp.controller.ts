import {
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { SkipSerialize } from '@/common/decorators/SkipSerialize.decorator';
import { AuthorizationGuard } from '@/modules/Roles/Authorization.guard';
import { PulseMcpService } from './PulseMcp.service';

const NO_SESSIONS = {
  jsonrpc: '2.0',
  error: {
    code: -32000,
    message: 'This server has no sessions: send each request with POST.',
  },
  id: null,
};

/** PulseARR B8: the MCP endpoint. Sign in with an API key: "Authorization: Bearer bc_…". */
@Controller('mcp')
@ApiExcludeController()
@SkipSerialize()
@UseGuards(AuthorizationGuard)
export class PulseMcpController {
  constructor(private readonly mcp: PulseMcpService) {}

  @Post()
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  async post(@Req() req: Request, @Res() res: Response): Promise<void> {
    const ability = (req as any).ability;
    if (!PulseMcpService.canUse(ability))
      throw new ForbiddenException(
        'Your role cannot read reports, so it cannot use the MCP server.',
      );
    await this.mcp.handle(req, res, ability);
  }

  // Without sessions there is no stream to open and nothing to end.
  @Get()
  @HttpCode(405)
  get(@Res() res: Response) {
    res.status(405).set('Allow', 'POST').json(NO_SESSIONS);
  }

  @Delete()
  @HttpCode(405)
  delete(@Res() res: Response) {
    res.status(405).set('Allow', 'POST').json(NO_SESSIONS);
  }
}
