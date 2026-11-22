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
import { RequestsService } from './requests.service';
import { AuthService } from '../auth/auth.service';

@ApiTags('Requests')
@Controller('requests')
export class RequestsController {
  constructor(
    private readonly requestsService: RequestsService,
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

  @Get()
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Get incoming and outgoing requests' })
  async getRequests(@Req() req: Request) {
    const userId = this.getUserIdFromReq(req);
    return this.requestsService.getRequests(userId);
  }

  @Get(':id')
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Get request details by ID' })
  async getRequestById(@Req() req: Request, @Param('id') id: string) {
    const userId = this.getUserIdFromReq(req);
    return this.requestsService.getRequestById(id, userId);
  }

  @Post()
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Send exchange request to another student' })
  async createRequest(
    @Req() req: Request,
    @Body() body: { recipient?: string; recipientId?: string; message?: string }
  ) {
    const userId = this.getUserIdFromReq(req);
    const recipientId = body.recipient || body.recipientId || '';
    return this.requestsService.createRequest(userId, recipientId, body.message);
  }

  @Patch(':id/status')
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Accept or decline exchange request' })
  async updateStatus(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { status: string }
  ) {
    const userId = this.getUserIdFromReq(req);
    return this.requestsService.updateRequestStatus(id, userId, body.status);
  }
}
