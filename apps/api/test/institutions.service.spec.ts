import {
  ConflictException,
  NotFoundException,
  BadRequestException,
  GoneException,
} from '@nestjs/common';
import crypto from 'crypto';
import {
  InstitutionStatus,
  DomainVerificationStatus,
  MemberRole,
  AccountStatus,
} from '@skillswap/database';
import { InstitutionsService } from '../src/modules/institutions/institutions.service';
import { PrismaService } from '../src/modules/database/prisma.service';
import { MailService } from '../src/modules/mail/mail.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { DnsResolverService } from '../src/modules/institutions/dns-resolver.service';

describe('InstitutionsService (Unit Tests)', () => {
  let service: InstitutionsService;
  let mockPrisma: any;
  let mockMailService: any;
  let mockAuthService: any;
  let mockDnsResolver: any;

  beforeEach(() => {
    mockPrisma = {
      institution: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      institutionDomain: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      adminInvite: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      membership: {
        upsert: jest.fn(),
      },
      auditLog: {
        create: jest.fn(),
      },
      $transaction: jest.fn((callback) => callback(mockPrisma)),
    };

    mockMailService = {
      sendAdminInviteEmail: jest.fn().mockResolvedValue({ success: true, messageId: 'msg-123' }),
    };

    mockAuthService = {
      generateSessionToken: jest.fn().mockReturnValue('mock-session-token-xyz'),
    };

    mockDnsResolver = {
      resolveTxt: jest.fn(),
    };

    service = new InstitutionsService(
      mockPrisma as unknown as PrismaService,
      mockMailService as unknown as MailService,
      mockAuthService as unknown as AuthService,
      mockDnsResolver as unknown as DnsResolverService
    );
  });

  describe('Slug Normalization', () => {
    it('normalizes uppercase, spaces, and underscores to lowercase hyphens', () => {
      expect(service.normalizeSlug('Apex Institute of Technology')).toBe('apex-institute-of-technology');
      expect(service.normalizeSlug('MIT_Cambridge_Campus')).toBe('mit-cambridge-campus');
    });

    it('removes special characters and trims excess hyphens', () => {
      expect(service.normalizeSlug('---Stanford!!!---University---')).toBe('stanford-university');
      expect(service.normalizeSlug('IIT-Bombay #1')).toBe('iit-bombay-1');
    });

    it('throws BadRequestException for empty or invalid slugs', () => {
      expect(() => service.normalizeSlug('')).toThrow(BadRequestException);
      expect(() => service.normalizeSlug('!!!@@@###')).toThrow(BadRequestException);
    });
  });

  describe('Domain Normalization', () => {
    it('strips https://, http://, and trailing slashes', () => {
      expect(service.normalizeDomain('https://college.edu/')).toBe('college.edu');
      expect(service.normalizeDomain('http://university.ac.uk//')).toBe('university.ac.uk');
      expect(service.normalizeDomain('https://CAMPUS.EDU/path/to/page')).toBe('campus.edu');
    });

    it('strips ports and trailing spaces', () => {
      expect(service.normalizeDomain('  https://portal.school.edu:8080/  ')).toBe('portal.school.edu');
    });

    it('throws BadRequestException for domains without a dot or invalid input', () => {
      expect(() => service.normalizeDomain('localhost')).toThrow(BadRequestException);
      expect(() => service.normalizeDomain('')).toThrow(BadRequestException);
    });
  });

  describe('Institution Application (apply)', () => {
    it('rejects duplicate institution slugs with 409 Conflict', async () => {
      mockPrisma.institution.findUnique.mockResolvedValueOnce({
        id: 'inst-1',
        slug: 'apex-tech',
      });

      await expect(
        service.apply({
          name: 'Apex Tech',
          slug: 'apex-tech',
          domain: 'https://apex.edu/',
          contactEmail: 'admin@apex.edu',
        })
      ).rejects.toThrow(ConflictException);

      expect(mockPrisma.institution.create).not.toHaveBeenCalled();
    });

    it('creates institution with status PENDING_VERIFICATION and normalized domain', async () => {
      mockPrisma.institution.findUnique.mockResolvedValueOnce(null);
      mockPrisma.institution.create.mockImplementationOnce(({ data }: any) => ({
        id: 'inst-1',
        name: data.name,
        slug: data.slug,
        status: data.status,
        timezone: data.timezone,
        countryCode: data.countryCode,
        contactEmail: data.contactEmail,
        createdAt: new Date(),
        domains: [
          {
            id: 'domain-1',
            domain: data.domains.create.domain,
            status: data.domains.create.status,
            verificationToken: data.domains.create.verificationToken,
          },
        ],
      }));

      const result = await service.apply({
        name: 'Apex Institute of Technology',
        slug: 'APEX_TECH',
        domain: 'https://apex.edu/',
        contactEmail: 'admin@apex.edu',
      });

      expect(result.institution.status).toBe(InstitutionStatus.PENDING_VERIFICATION);
      expect(result.institution.slug).toBe('apex-tech');
      expect(result.domain.domain).toBe('apex.edu');
      expect(result.domain.status).toBe(DomainVerificationStatus.PENDING);
      expect(result.domain.verificationToken).toHaveLength(32);
      expect(result.domain.challengeValue).toBe(
        `skillswap-domain-verification=${result.domain.verificationToken}`
      );
    });
  });

  describe('Domain Verification Token Generation', () => {
    it('generates a 32-character opaque challenge token', async () => {
      mockPrisma.institution.findUnique.mockResolvedValueOnce({
        id: 'inst-1',
        domains: [{ id: 'dom-1', domain: 'apex.edu', status: DomainVerificationStatus.PENDING }],
      });
      mockPrisma.institutionDomain.update.mockImplementationOnce(({ data }: any) => ({
        id: 'dom-1',
        domain: 'apex.edu',
        verificationToken: data.verificationToken,
        status: DomainVerificationStatus.PENDING,
      }));

      const res = await service.generateDomainVerification('inst-1');
      expect(res.verificationToken).toHaveLength(32);
      expect(res.challengeRecord).toBe('_skillswap-challenge.apex.edu');
      expect(res.challengeValue).toBe(`skillswap-domain-verification=${res.verificationToken}`);
    });

    it('throws NotFoundException if institution does not exist', async () => {
      mockPrisma.institution.findUnique.mockResolvedValueOnce(null);
      await expect(service.generateDomainVerification('nonexistent-id')).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('Domain Verification Confirmation (confirmDomainVerification)', () => {
    it('updates domain to VERIFIED and records verifiedAt when DNS matches', async () => {
      const token = 'abcdef1234567890abcdef1234567890';
      mockPrisma.institution.findUnique.mockResolvedValueOnce({
        id: 'inst-1',
        domains: [
          {
            id: 'dom-1',
            domain: 'apex.edu',
            verificationToken: token,
            status: DomainVerificationStatus.PENDING,
          },
        ],
      });
      mockDnsResolver.resolveTxt.mockResolvedValueOnce([
        [`skillswap-domain-verification=${token}`],
      ]);
      mockPrisma.institutionDomain.update.mockImplementationOnce(({ data }: any) => ({
        id: 'dom-1',
        domain: 'apex.edu',
        status: data.status,
        verifiedAt: data.verifiedAt,
      }));

      const res = await service.confirmDomainVerification('inst-1');
      expect(res.success).toBe(true);
      expect(res.domain.status).toBe(DomainVerificationStatus.VERIFIED);
      expect(res.domain.verifiedAt).toBeInstanceOf(Date);
    });

    it('returns 400 Bad Request if DNS TXT record is missing', async () => {
      mockPrisma.institution.findUnique.mockResolvedValueOnce({
        id: 'inst-1',
        domains: [
          {
            id: 'dom-1',
            domain: 'apex.edu',
            verificationToken: 'token-xyz',
            status: DomainVerificationStatus.PENDING,
          },
        ],
      });
      mockDnsResolver.resolveTxt.mockRejectedValueOnce(new Error('queryTxt ENOTFOUND'));

      await expect(service.confirmDomainVerification('inst-1')).rejects.toThrow(BadRequestException);
    });

    it('returns 400 Bad Request if challenge string does not match', async () => {
      mockPrisma.institution.findUnique.mockResolvedValueOnce({
        id: 'inst-1',
        domains: [
          {
            id: 'dom-1',
            domain: 'apex.edu',
            verificationToken: 'correct-token',
            status: DomainVerificationStatus.PENDING,
          },
        ],
      });
      mockDnsResolver.resolveTxt.mockResolvedValueOnce([
        ['skillswap-domain-verification=wrong-token'],
      ]);

      await expect(service.confirmDomainVerification('inst-1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('Admin Invitation Creation (createAdminInvite)', () => {
    it('generates 32-byte hex raw token, stores SHA-256 hash, and sets 48h expiration', async () => {
      mockPrisma.institution.findUnique.mockResolvedValueOnce({
        id: 'inst-1',
        name: 'Apex Institute',
      });
      mockPrisma.adminInvite.create.mockImplementationOnce(({ data }: any) => ({
        id: 'invite-1',
        ...data,
      }));

      const before = Date.now();
      const res = await service.createAdminInvite('inst-1', {
        email: 'Admin@Apex.Edu',
      });
      const after = Date.now();

      expect(res.success).toBe(true);
      expect(res.email).toBe('admin@apex.edu');
      expect(res.rawToken).toHaveLength(64); // 32 bytes = 64 hex characters

      // Verify stored tokenHash matches SHA-256 of rawToken
      const expectedHash = crypto.createHash('sha256').update(res.rawToken).digest('hex');
      expect(mockPrisma.adminInvite.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          institutionId: 'inst-1',
          email: 'admin@apex.edu',
          tokenHash: expectedHash,
          role: MemberRole.INSTITUTION_ADMIN,
        }),
      });

      // Verify expiration is ~48 hours
      const inviteData = mockPrisma.adminInvite.create.mock.calls[0][0].data;
      const fortyEightHoursMs = 48 * 60 * 60 * 1000;
      expect(inviteData.expiresAt.getTime()).toBeGreaterThanOrEqual(before + fortyEightHoursMs - 1000);
      expect(inviteData.expiresAt.getTime()).toBeLessThanOrEqual(after + fortyEightHoursMs + 1000);

      // Verify mail dispatch was called with rawToken link
      expect(mockMailService.sendAdminInviteEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'admin@apex.edu',
          institutionName: 'Apex Institute',
          inviteUrl: expect.stringContaining(res.rawToken),
        })
      );
    });
  });

  describe('Admin Invitation Acceptance (acceptAdminInvite)', () => {
    const rawToken = '11223344556677889900aabbccddeeff11223344556677889900aabbccddeeff';
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    it('rejects expired tokens (> 48 hours) with 410 Gone', async () => {
      mockPrisma.adminInvite.findUnique.mockResolvedValueOnce({
        id: 'invite-1',
        tokenHash,
        institutionId: 'inst-1',
        email: 'admin@apex.edu',
        expiresAt: new Date(Date.now() - 1000), // Expired
        acceptedAt: null,
      });

      await expect(
        service.acceptAdminInvite(rawToken, {
          name: 'Jane Doe',
          password: 'Password123!',
        })
      ).rejects.toThrow(GoneException);
    });

    it('rejects already accepted tokens with 410 Gone', async () => {
      mockPrisma.adminInvite.findUnique.mockResolvedValueOnce({
        id: 'invite-1',
        tokenHash,
        institutionId: 'inst-1',
        email: 'admin@apex.edu',
        expiresAt: new Date(Date.now() + 100000),
        acceptedAt: new Date(), // Already accepted
      });

      await expect(
        service.acceptAdminInvite(rawToken, {
          name: 'Jane Doe',
          password: 'Password123!',
        })
      ).rejects.toThrow(GoneException);
    });

    it('rejects non-existent tokens with 404 NotFound', async () => {
      mockPrisma.adminInvite.findUnique.mockResolvedValueOnce(null);

      await expect(
        service.acceptAdminInvite('invalid-token', {
          name: 'Jane Doe',
          password: 'Password123!',
        })
      ).rejects.toThrow(NotFoundException);
    });

    it('happy-path: creates User, assigns INSTITUTION_ADMIN, marks accepted, sets PILOT_ACTIVE, and logs AuditLog', async () => {
      const mockInvite = {
        id: 'invite-1',
        tokenHash,
        institutionId: 'inst-1',
        email: 'admin@apex.edu',
        expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
        acceptedAt: null,
        institution: {
          id: 'inst-1',
          name: 'Apex Institute',
          slug: 'apex-tech',
        },
      };

      mockPrisma.adminInvite.findUnique.mockResolvedValueOnce(mockInvite);
      mockPrisma.user.findUnique.mockResolvedValueOnce(null);
      mockPrisma.user.create.mockResolvedValueOnce({
        id: 'user-1',
        emailNormalized: 'admin@apex.edu',
        displayName: 'Dr. Jane Doe',
      });
      mockPrisma.membership.upsert.mockResolvedValueOnce({
        id: 'mem-1',
        institutionId: 'inst-1',
        userId: 'user-1',
        role: MemberRole.INSTITUTION_ADMIN,
        status: AccountStatus.ACTIVE,
      });
      mockPrisma.institution.update.mockResolvedValueOnce({
        id: 'inst-1',
        name: 'Apex Institute',
        slug: 'apex-tech',
        status: InstitutionStatus.PILOT_ACTIVE,
      });
      mockPrisma.adminInvite.update.mockResolvedValueOnce({
        id: 'invite-1',
        acceptedAt: new Date(),
      });
      mockPrisma.auditLog.create.mockResolvedValueOnce({
        id: 'audit-1',
      });

      const mockRes = { cookie: jest.fn() } as any;

      const res = await service.acceptAdminInvite(
        rawToken,
        {
          name: 'Dr. Jane Doe',
          password: 'SecureAdminPassword123!',
        },
        mockRes
      );

      expect(res.success).toBe(true);
      expect(res.institution.status).toBe(InstitutionStatus.PILOT_ACTIVE);
      expect(res.membership.role).toBe(MemberRole.INSTITUTION_ADMIN);
      expect(res.token).toBe('mock-session-token-xyz');

      // Verify cookie was set
      expect(mockRes.cookie).toHaveBeenCalledWith(
        'session_token',
        'mock-session-token-xyz',
        expect.objectContaining({ httpOnly: true })
      );

      // Verify AuditLog was created
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          institutionId: 'inst-1',
          actorType: 'USER',
          actorId: 'user-1',
          action: 'TENANT_ACTIVATED',
          targetType: 'INSTITUTION',
          targetId: 'inst-1',
        }),
      });
    });
  });
});
