import {
  Controller,
  Post,
  Param,
  Body,
  SetMetadata,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { InstitutionsService } from './institutions.service';
import { CreateInstitutionApplicationDto } from './dto/create-institution-application.dto';
import { DomainVerificationDto } from './dto/domain-verification.dto';
import { CreateAdminInviteDto } from './dto/create-admin-invite.dto';

@ApiTags('Institutions')
@SetMetadata('isPublic', true)
@Controller(['v1/institution-applications', 'institution-applications'])
export class InstitutionApplicationsController {
  constructor(private readonly institutionsService: InstitutionsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Submit institution application',
    description:
      'Creates an institution in PENDING_VERIFICATION status, normalizes domain, and generates a DNS verification token. Rejects duplicate slugs with 409 Conflict.',
  })
  @ApiResponse({ status: 201, description: 'Application registered successfully' })
  @ApiResponse({ status: 409, description: 'Institution slug already registered' })
  @ApiResponse({ status: 400, description: 'Invalid input parameters or domain format' })
  async apply(@Body() dto: CreateInstitutionApplicationDto) {
    return this.institutionsService.apply(dto);
  }
}

@ApiTags('Institutions')
@SetMetadata('isPublic', true)
@Controller(['v1/institutions', 'institutions'])
export class InstitutionsController {
  constructor(private readonly institutionsService: InstitutionsService) {}

  @Post(':id/domains/verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate DNS TXT challenge token for domain verification',
    description:
      'Generates a 32-character opaque challenge token: skillswap-domain-verification=<token>',
  })
  @ApiParam({ name: 'id', description: 'Institution UUID' })
  @ApiResponse({ status: 200, description: 'Domain challenge token generated' })
  @ApiResponse({ status: 404, description: 'Institution or domain not found' })
  async generateDomainVerification(
    @Param('id') institutionId: string,
    @Body() dto: DomainVerificationDto
  ) {
    return this.institutionsService.generateDomainVerification(institutionId, dto?.domain);
  }

  @Post(':id/domains/verification/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Confirm DNS TXT domain verification',
    description:
      'Queries DNS TXT records for _skillswap-challenge.<domain> using Node dns.promises.resolveTxt. If matched, updates domain to VERIFIED and sets verifiedAt.',
  })
  @ApiParam({ name: 'id', description: 'Institution UUID' })
  @ApiResponse({ status: 200, description: 'Domain successfully verified' })
  @ApiResponse({ status: 400, description: 'DNS TXT record missing or challenge token mismatch' })
  @ApiResponse({ status: 404, description: 'Institution or domain not found' })
  async confirmDomainVerification(
    @Param('id') institutionId: string,
    @Body() dto: DomainVerificationDto
  ) {
    return this.institutionsService.confirmDomainVerification(institutionId, dto?.domain);
  }

  @Post(':id/admin-invites')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Invite institution primary administrator',
    description:
      'Generates a single-use, 48-hour expiring invite token stored as SHA-256 hash. Dispatches invitation email with link.',
  })
  @ApiParam({ name: 'id', description: 'Institution UUID' })
  @ApiResponse({ status: 201, description: 'Administrator invitation created and emailed' })
  @ApiResponse({ status: 404, description: 'Institution not found' })
  async createAdminInvite(
    @Param('id') institutionId: string,
    @Body() dto: CreateAdminInviteDto
  ) {
    return this.institutionsService.createAdminInvite(institutionId, dto);
  }
}
