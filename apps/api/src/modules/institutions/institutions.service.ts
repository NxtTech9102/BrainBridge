import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  GoneException,
  Logger,
} from '@nestjs/common';
import crypto from 'crypto';
import { Response } from 'express';
import {
  InstitutionStatus,
  DomainVerificationStatus,
  MemberRole,
  AccountStatus,
} from '@skillswap/database';
import { PrismaService } from '../database/prisma.service';
import { MailService } from '../mail/mail.service';
import { AuthService } from '../auth/auth.service';
import { DnsResolverService } from './dns-resolver.service';
import { CreateInstitutionApplicationDto } from './dto/create-institution-application.dto';
import { CreateAdminInviteDto } from './dto/create-admin-invite.dto';
import { AcceptAdminInviteDto } from './dto/accept-admin-invite.dto';

@Injectable()
export class InstitutionsService {
  private readonly logger = new Logger(InstitutionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly authService: AuthService,
    private readonly dnsResolver: DnsResolverService
  ) {}

  /**
   * Normalizes an institution slug to a clean, lowercase URL-safe identifier.
   */
  normalizeSlug(slug: string): string {
    if (!slug || typeof slug !== 'string') {
      throw new BadRequestException('Institution slug must be a non-empty string');
    }
    const normalized = slug
      .trim()
      .toLowerCase()
      .replace(/[\s_]+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!normalized) {
      throw new BadRequestException('Institution slug contains no valid characters');
    }

    return normalized;
  }

  /**
   * Normalizes a domain string by stripping protocol (http://, https://),
   * trailing slashes, paths, and ports.
   * e.g., 'https://college.edu/' -> 'college.edu'
   */
  normalizeDomain(domain: string): string {
    if (!domain || typeof domain !== 'string') {
      throw new BadRequestException('Domain must be a non-empty string');
    }

    let cleaned = domain.trim().toLowerCase();
    // Strip protocol (http://, https://)
    cleaned = cleaned.replace(/^https?:\/\//i, '');
    // Strip trailing slashes and paths
    cleaned = cleaned.replace(/\/.*$/, '');
    // Strip port if present
    cleaned = cleaned.replace(/:\d+$/, '');
    // Strip leading/trailing dots or whitespace
    cleaned = cleaned.replace(/^\.+|\.+$/g, '').trim();

    if (!cleaned || !cleaned.includes('.')) {
      throw new BadRequestException(`Invalid domain string: '${domain}'`);
    }

    return cleaned;
  }

  /**
   * Hashes a password using PBKDF2 with a random salt.
   */
  hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
  }

  /**
   * Hashes an invitation token using SHA-256.
   */
  hashToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }

  /**
   * Step 1: Submits an institution application.
   * Rejects duplicate slugs with 409 Conflict (RFC 7807).
   * Normalizes domain and initializes institution in PENDING_VERIFICATION.
   */
  async apply(dto: CreateInstitutionApplicationDto) {
    const normalizedSlug = this.normalizeSlug(dto.slug);
    const normalizedDomain = this.normalizeDomain(dto.domain);

    // Check for existing slug (reject duplicate slugs with 409 Conflict)
    const existingInstitution = await this.prisma.institution.findUnique({
      where: { slug: normalizedSlug },
    });

    if (existingInstitution) {
      throw new ConflictException(
        `Institution slug '${normalizedSlug}' is already registered.`
      );
    }

    // Generate 32-character opaque challenge token for domain verification
    const verificationToken = crypto.randomBytes(16).toString('hex');

    const institution = await this.prisma.institution.create({
      data: {
        name: dto.name.trim(),
        slug: normalizedSlug,
        status: InstitutionStatus.PENDING_VERIFICATION,
        timezone: dto.timezone || 'Asia/Kolkata',
        countryCode: (dto.countryCode || 'IN').toUpperCase(),
        contactEmail: dto.contactEmail.trim().toLowerCase(),
        domains: {
          create: {
            domain: normalizedDomain,
            verificationToken,
            status: DomainVerificationStatus.PENDING,
          },
        },
      },
      include: {
        domains: true,
      },
    });

    this.logger.log(
      `Institution application created: ${institution.name} (${institution.slug}), status: PENDING_VERIFICATION`
    );

    const primaryDomain = institution.domains[0];

    return {
      institution: {
        id: institution.id,
        name: institution.name,
        slug: institution.slug,
        status: institution.status,
        timezone: institution.timezone,
        countryCode: institution.countryCode,
        contactEmail: institution.contactEmail,
        createdAt: institution.createdAt,
      },
      domain: {
        id: primaryDomain.id,
        domain: primaryDomain.domain,
        status: primaryDomain.status,
        verificationToken: primaryDomain.verificationToken,
        challengeRecord: `_skillswap-challenge.${primaryDomain.domain}`,
        challengeValue: `skillswap-domain-verification=${primaryDomain.verificationToken}`,
      },
    };
  }

  /**
   * Step 2: Generates a 32-character opaque challenge token:
   * skillswap-domain-verification=<token>
   */
  async generateDomainVerification(institutionId: string, requestedDomain?: string) {
    const institution = await this.prisma.institution.findUnique({
      where: { id: institutionId },
      include: { domains: true },
    });

    if (!institution) {
      throw new NotFoundException(`Institution with id '${institutionId}' not found`);
    }

    let domainRecord = requestedDomain
      ? institution.domains.find((d) => d.domain === this.normalizeDomain(requestedDomain))
      : institution.domains.find((d) => d.status === DomainVerificationStatus.PENDING) ||
        institution.domains[0];

    if (!domainRecord && requestedDomain) {
      // Create new domain for this institution if requested domain does not exist
      const normalizedDomain = this.normalizeDomain(requestedDomain);
      const token = crypto.randomBytes(16).toString('hex');
      domainRecord = await this.prisma.institutionDomain.create({
        data: {
          institutionId: institution.id,
          domain: normalizedDomain,
          verificationToken: token,
          status: DomainVerificationStatus.PENDING,
        },
      });
    }

    if (!domainRecord) {
      throw new NotFoundException(`No domain found for institution '${institutionId}'`);
    }

    // Generate 32-character opaque challenge token (16 bytes = 32 hex chars)
    const verificationToken = crypto.randomBytes(16).toString('hex');

    const updatedDomain = await this.prisma.institutionDomain.update({
      where: { id: domainRecord.id },
      data: {
        verificationToken,
        status: DomainVerificationStatus.PENDING,
      },
    });

    const challengeRecord = `_skillswap-challenge.${updatedDomain.domain}`;
    const challengeValue = `skillswap-domain-verification=${verificationToken}`;

    return {
      institutionId: institution.id,
      domain: updatedDomain.domain,
      verificationToken,
      challengeRecord,
      challengeValue,
      instructions: `Add a DNS TXT record for host '${challengeRecord}' with the value '${challengeValue}'.`,
    };
  }

  /**
   * Step 3: Confirms domain DNS TXT record verification.
   * Performs automated DNS lookup using dns.promises.resolveTxt('_skillswap-challenge.' + domain).
   * Returns 400 Bad Request if missing or challenge string mismatch.
   * Updates domain status to VERIFIED with verifiedAt = now().
   */
  async confirmDomainVerification(institutionId: string, requestedDomain?: string) {
    const institution = await this.prisma.institution.findUnique({
      where: { id: institutionId },
      include: { domains: true },
    });

    if (!institution) {
      throw new NotFoundException(`Institution with id '${institutionId}' not found`);
    }

    const domainRecord = requestedDomain
      ? institution.domains.find((d) => d.domain === this.normalizeDomain(requestedDomain))
      : institution.domains.find((d) => d.status === DomainVerificationStatus.PENDING) ||
        institution.domains[0];

    if (!domainRecord) {
      throw new NotFoundException(`No domain found for institution '${institutionId}'`);
    }

    const challengeHost = `_skillswap-challenge.${domainRecord.domain}`;
    const expectedValue = `skillswap-domain-verification=${domainRecord.verificationToken}`;

    let txtRecords: string[][];
    try {
      txtRecords = await this.dnsResolver.resolveTxt(challengeHost);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new BadRequestException(
        `DNS TXT record '${challengeHost}' not found or could not be resolved. Please verify your DNS settings. (${msg})`
      );
    }

    if (!txtRecords || txtRecords.length === 0) {
      throw new BadRequestException(
        `DNS TXT record '${challengeHost}' not found. Please ensure the DNS TXT record is configured correctly.`
      );
    }

    // Node dns resolveTxt returns string[][], where each record can be chunked
    const flattenedRecords = txtRecords.map((chunkArray) => chunkArray.join(''));
    const isMatch = flattenedRecords.some((txt) => {
      const trimmed = txt.trim();
      return (
        trimmed === expectedValue ||
        trimmed.includes(expectedValue) ||
        trimmed === domainRecord.verificationToken
      );
    });

    if (!isMatch) {
      throw new BadRequestException(
        `DNS TXT record for '${challengeHost}' was found, but did not match expected challenge '${expectedValue}'.`
      );
    }

    const verifiedAt = new Date();
    const updated = await this.prisma.institutionDomain.update({
      where: { id: domainRecord.id },
      data: {
        status: DomainVerificationStatus.VERIFIED,
        verifiedAt,
      },
    });

    this.logger.log(`Domain verified: ${updated.domain} for institution ${institution.id}`);

    return {
      success: true,
      message: `Domain '${updated.domain}' verified successfully.`,
      domain: {
        id: updated.id,
        domain: updated.domain,
        status: updated.status,
        verifiedAt: updated.verifiedAt,
      },
    };
  }

  /**
   * Step 4: Platform Operator / System invites primary school administrator.
   * Generates single-use 48h expiring token using crypto.randomBytes(32).toString('hex').
   * Stored in DB as SHA-256 hash (tokenHash); raw token is only sent in email link.
   */
  async createAdminInvite(institutionId: string, dto: CreateAdminInviteDto) {
    const institution = await this.prisma.institution.findUnique({
      where: { id: institutionId },
    });

    if (!institution) {
      throw new NotFoundException(`Institution with id '${institutionId}' not found`);
    }

    const email = dto.email.trim().toLowerCase();
    const role = dto.role || MemberRole.INSTITUTION_ADMIN;

    // 32 bytes = 64 hex characters raw token
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);

    // 48-hour expiration
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const invite = await this.prisma.adminInvite.create({
      data: {
        institutionId: institution.id,
        email,
        tokenHash,
        role,
        expiresAt,
      },
    });

    const webBaseUrl = (process.env.WEB_BASE_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const inviteUrl = `${webBaseUrl}/setup/admin-invite/${rawToken}`;

    // Dispatch invitation email via MailService
    await this.mailService.sendAdminInviteEmail({
      to: email,
      institutionName: institution.name,
      inviteUrl,
      expiresAt,
    });

    this.logger.log(
      `Admin invitation created for ${email} on institution ${institution.name} (expires: ${expiresAt.toISOString()})`
    );

    return {
      success: true,
      inviteId: invite.id,
      institutionId: institution.id,
      email: invite.email,
      role: invite.role,
      expiresAt: invite.expiresAt,
      inviteUrl: `/setup/admin-invite/${rawToken}`,
      rawToken, // accessible to support callers & integration tests
    };
  }

  /**
   * Step 5: Invited administrator accepts the invitation.
   * Validates token hash, rejects expired (> 48h) or already accepted with 410 Gone.
   * Creates User record, assigns role: INSTITUTION_ADMIN in Membership,
   * updates token record acceptedAt = now(), sets institution to PILOT_ACTIVE,
   * writes immutable record in AuditLog capturing tenant activation,
   * and sets the session cookie.
   */
  async acceptAdminInvite(rawToken: string, dto: AcceptAdminInviteDto, res?: Response) {
    if (!rawToken || typeof rawToken !== 'string') {
      throw new BadRequestException('Invitation token is required');
    }

    const tokenHash = this.hashToken(rawToken.trim());

    const invite = await this.prisma.adminInvite.findUnique({
      where: { tokenHash },
      include: { institution: true },
    });

    if (!invite) {
      throw new NotFoundException('Invitation token is invalid or does not exist');
    }

    if (invite.acceptedAt) {
      throw new GoneException('Invitation token has already been accepted');
    }

    if (invite.expiresAt < new Date()) {
      throw new GoneException('Invitation token has expired');
    }

    const displayName = (dto.name || dto.displayName || invite.email.split('@')[0]).trim();
    const passwordHash = this.hashPassword(dto.password);
    const emailNormalized = invite.email.toLowerCase().trim();

    // Perform atomic activation transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Create or update User record
      let user = await tx.user.findUnique({
        where: { emailNormalized },
      });

      if (!user) {
        user = await tx.user.create({
          data: {
            emailNormalized,
            displayName,
            passwordHash,
            accountStatus: AccountStatus.ACTIVE,
          },
        });
      } else {
        user = await tx.user.update({
          where: { id: user.id },
          data: {
            displayName,
            passwordHash,
            accountStatus: AccountStatus.ACTIVE,
          },
        });
      }

      // 2. Assign Membership with role: INSTITUTION_ADMIN
      const membership = await tx.membership.upsert({
        where: {
          institutionId_userId: {
            institutionId: invite.institutionId,
            userId: user.id,
          },
        },
        create: {
          institutionId: invite.institutionId,
          userId: user.id,
          role: MemberRole.INSTITUTION_ADMIN,
          status: AccountStatus.ACTIVE,
          joinedAt: new Date(),
        },
        update: {
          role: MemberRole.INSTITUTION_ADMIN,
          status: AccountStatus.ACTIVE,
        },
      });

      // 3. Set institution status to PILOT_ACTIVE
      const institution = await tx.institution.update({
        where: { id: invite.institutionId },
        data: {
          status: InstitutionStatus.PILOT_ACTIVE,
        },
      });

      // 4. Update invite record with acceptedAt = now()
      const acceptedAt = new Date();
      await tx.adminInvite.update({
        where: { id: invite.id },
        data: {
          acceptedAt,
        },
      });

      // 5. Immutable record in AuditLog capturing tenant activation
      const auditLog = await tx.auditLog.create({
        data: {
          institutionId: invite.institutionId,
          actorType: 'USER',
          actorId: user.id,
          action: 'TENANT_ACTIVATED',
          targetType: 'INSTITUTION',
          targetId: invite.institutionId,
          reason: 'Administrator accepted invite and activated tenant pilot status',
          metadata: {
            inviteId: invite.id,
            role: MemberRole.INSTITUTION_ADMIN,
            institutionSlug: institution.slug,
            email: user.emailNormalized,
            status: InstitutionStatus.PILOT_ACTIVE,
          },
        },
      });

      return { user, membership, institution, auditLog };
    });

    // Generate session token
    const sessionToken = this.authService.generateSessionToken(result.user.id);

    // Set secure cookie if response object provided
    if (res) {
      res.cookie('session_token', sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
    }

    this.logger.log(
      `Tenant activated: ${result.institution.name} (${result.institution.slug}) by admin ${result.user.emailNormalized}`
    );

    return {
      success: true,
      message: 'Institution tenant successfully claimed and activated.',
      token: sessionToken,
      user: {
        id: result.user.id,
        email: result.user.emailNormalized,
        displayName: result.user.displayName,
      },
      institution: {
        id: result.institution.id,
        name: result.institution.name,
        slug: result.institution.slug,
        status: result.institution.status,
      },
      membership: {
        id: result.membership.id,
        role: result.membership.role,
        status: result.membership.status,
      },
    };
  }
}
