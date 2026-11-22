import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Req,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request } from 'express';
import { MeetingsService, ScheduleMeetingInput } from './meetings.service';
import { AuthService } from '../auth/auth.service';

@ApiTags('Meetings')
@Controller('meetings')
export class MeetingsController {
  constructor(
    private readonly meetingsService: MeetingsService,
    private readonly authService: AuthService
  ) {}

  private getUserIdFromReq(req: Request): string {
    const authHeader = req.headers.authorization;
    let token: string | undefined = undefined;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (req.cookies?.session_token) {
      token = req.cookies.session_token;
    }

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    const userId = this.authService.verifySessionToken(token);
    if (!userId) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    return userId;
  }

  @Post('schedule')
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Schedule a peer study meeting' })
  async schedule(@Req() req: Request, @Body() body: ScheduleMeetingInput) {
    const userId = this.getUserIdFromReq(req);
    return this.meetingsService.scheduleMeeting(userId, body);
  }

  @Get('request/:requestId')
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Get meetings for a specific exchange request' })
  async getMeetingsForRequest(
    @Req() req: Request,
    @Param('requestId') requestId: string
  ) {
    const userId = this.getUserIdFromReq(req);
    return this.meetingsService.getMeetingsForRequest(requestId, userId);
  }

  @Patch(':id/cancel')
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Cancel a scheduled meeting' })
  async cancelMeeting(@Req() req: Request, @Param('id') id: string) {
    const userId = this.getUserIdFromReq(req);
    return this.meetingsService.cancelMeeting(id, userId);
  }
}
