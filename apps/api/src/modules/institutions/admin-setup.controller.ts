import {
  Controller,
  Post,
  Param,
  Body,
  Res,
  SetMetadata,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { Response } from 'express';
import { InstitutionsService } from './institutions.service';
import { AcceptAdminInviteDto } from './dto/accept-admin-invite.dto';

@ApiTags('Admin Onboarding & Setup')
@SetMetadata('isPublic', true)
@Controller(['v1/setup', 'setup'])
export class AdminSetupController {
  constructor(private readonly institutionsService: InstitutionsService) {}

  @Post('admin-invite/:token/accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Accept administrator invitation and claim tenant',
    description:
      'Validates single-use token, creates User, assigns role INSTITUTION_ADMIN, sets institution status to PILOT_ACTIVE, records AuditLog entry, and issues session cookie.',
  })
  @ApiParam({ name: 'token', description: 'Raw 64-character hex invitation token' })
  @ApiResponse({ status: 200, description: 'Tenant successfully claimed and activated' })
  @ApiResponse({ status: 400, description: 'Invalid token or input' })
  @ApiResponse({ status: 404, description: 'Invitation token not found' })
  @ApiResponse({ status: 410, description: 'Invitation token expired or already used' })
  async acceptAdminInvite(
    @Param('token') token: string,
    @Body() dto: AcceptAdminInviteDto,
    @Res({ passthrough: true }) res: Response
  ) {
    return this.institutionsService.acceptAdminInvite(token, dto, res);
  }
}
