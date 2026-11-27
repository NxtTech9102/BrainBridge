import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import {
  InstitutionStatus,
  DomainVerificationStatus,
  MemberRole,
  AccountStatus,
} from '@skillswap/database';
import { AppModule } from '../src/app.module';
import { ProblemDetailsFilter } from '../src/common/filters/problem-details.filter';
import { PrismaService } from '../src/modules/database/prisma.service';
import { MailService } from '../src/modules/mail/mail.service';
import { DnsResolverService } from '../src/modules/institutions/dns-resolver.service';

describe('Institution Onboarding & Admin Flow (Integration / E2E)', () => {
  let app: INestApplication;
  let baseUrl: string;

  // In-memory data store for integration tests
  const db = {
    institutions: new Map<string, any>(),
    domains: new Map<string, any>(),
    adminInvites: new Map<string, any>(),
    users: new Map<string, any>(),
    memberships: new Map<string, any>(),
    auditLogs: [] as any[],
  };

  const mockPrisma: any = {
    institution: {
      findUnique: jest.fn(({ where }: any) => {
        if (where.id) return Promise.resolve(db.institutions.get(where.id) || null);
        if (where.slug) {
          for (const inst of db.institutions.values()) {
            if (inst.slug === where.slug) return Promise.resolve(inst);
          }
          return Promise.resolve(null);
        }
        return Promise.resolve(null);
      }),
      create: jest.fn(({ data }: any) => {
        const id = 'inst-' + Math.random().toString(36).substring(2, 9);
        const domainId = 'dom-' + Math.random().toString(36).substring(2, 9);
        const domainRecord = {
          id: domainId,
          institutionId: id,
          domain: data.domains.create.domain,
          verificationToken: data.domains.create.verificationToken,
          status: data.domains.create.status,
          verifiedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        db.domains.set(domainId, domainRecord);

        const instRecord = {
          id,
          name: data.name,
          slug: data.slug,
          status: data.status,
          timezone: data.timezone,
          countryCode: data.countryCode,
          contactEmail: data.contactEmail,
          createdAt: new Date(),
          updatedAt: new Date(),
          domains: [domainRecord],
        };
        db.institutions.set(id, instRecord);
        return Promise.resolve(instRecord);
      }),
      update: jest.fn(({ where, data }: any) => {
        const inst = db.institutions.get(where.id);
        if (inst) {
          Object.assign(inst, data);
          return Promise.resolve(inst);
        }
        return Promise.resolve(null);
      }),
    },
    institutionDomain: {
      findUnique: jest.fn(({ where }: any) => Promise.resolve(db.domains.get(where.id) || null)),
      create: jest.fn(({ data }: any) => {
        const id = 'dom-' + Math.random().toString(36).substring(2, 9);
        const record = { id, ...data, verifiedAt: null, createdAt: new Date() };
        db.domains.set(id, record);
        const inst = db.institutions.get(data.institutionId);
        if (inst) inst.domains.push(record);
        return Promise.resolve(record);
      }),
      update: jest.fn(({ where, data }: any) => {
        const domain = db.domains.get(where.id);
        if (domain) {
          Object.assign(domain, data);
          return Promise.resolve(domain);
        }
        return Promise.resolve(null);
      }),
    },
    adminInvite: {
      findUnique: jest.fn(({ where }: any) => {
        if (where.tokenHash) {
          for (const inv of db.adminInvites.values()) {
            if (inv.tokenHash === where.tokenHash) {
              const inst = db.institutions.get(inv.institutionId);
              return Promise.resolve({ ...inv, institution: inst });
            }
          }
        }
        return Promise.resolve(null);
      }),
      create: jest.fn(({ data }: any) => {
        const id = 'invite-' + Math.random().toString(36).substring(2, 9);
        const record = { id, ...data, acceptedAt: null, createdAt: new Date() };
        db.adminInvites.set(id, record);
        return Promise.resolve(record);
      }),
      update: jest.fn(({ where, data }: any) => {
        const inv = db.adminInvites.get(where.id);
        if (inv) {
          Object.assign(inv, data);
          return Promise.resolve(inv);
        }
        return Promise.resolve(null);
      }),
    },
    user: {
      findMany: jest.fn(() => Promise.resolve([])),
      findUnique: jest.fn(({ where }: any) => {
        if (where.id) return Promise.resolve(db.users.get(where.id) || null);
        if (where.emailNormalized) {
          for (const u of db.users.values()) {
            if (u.emailNormalized === where.emailNormalized) return Promise.resolve(u);
          }
        }
        return Promise.resolve(null);
      }),
      create: jest.fn(({ data }: any) => {
        const id = 'user-' + Math.random().toString(36).substring(2, 9);
        const record = { id, ...data, createdAt: new Date() };
        db.users.set(id, record);
        return Promise.resolve(record);
      }),
      update: jest.fn(({ where, data }: any) => {
        const u = db.users.get(where.id);
        if (u) {
          Object.assign(u, data);
          return Promise.resolve(u);
        }
        return Promise.resolve(null);
      }),
    },
    membership: {
      upsert: jest.fn(({ where, create, update }: any) => {
        const key = `${create.institutionId}_${create.userId}`;
        let mem = db.memberships.get(key);
        if (mem) {
          Object.assign(mem, update);
        } else {
          mem = { id: 'mem-' + Math.random().toString(36).substring(2, 9), ...create };
          db.memberships.set(key, mem);
        }
        return Promise.resolve(mem);
      }),
    },
    auditLog: {
      create: jest.fn(({ data }: any) => {
        const id = 'audit-' + Math.random().toString(36).substring(2, 9);
        const record = { id, ...data, createdAt: new Date() };
        db.auditLogs.push(record);
        return Promise.resolve(record);
      }),
    },
    $transaction: jest.fn((callback: any) => callback(mockPrisma)),
  };

  const mockMailService = {
    sendAdminInviteEmail: jest.fn().mockResolvedValue({ success: true, messageId: 'msg-invite-1' }),
    sendMeetingInvitation: jest.fn(),
    sendOtpEmail: jest.fn(),
  };

  const mockDnsResolver = {
    resolveTxt: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .overrideProvider(MailService)
      .useValue(mockMailService)
      .overrideProvider(DnsResolverService)
      .useValue(mockDnsResolver)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.useGlobalFilters(new ProblemDetailsFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      })
    );

    await app.init();
    await app.listen(0);
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  // State shared across integration pipeline
  let createdInstitutionId: string;
  let verificationToken: string;
  let adminInviteRawToken: string;
  let adminSessionToken: string;

  describe('Full Happy-Path & Edge Case Lifecycle Flow', () => {
    it('Step 1: POST /api/v1/institution-applications successfully registers institution', async () => {
      const payload = {
        name: 'Apex Institute of Technology',
        slug: 'apex-tech',
        domain: 'https://apex.edu/',
        contactEmail: 'registrar@apex.edu',
        timezone: 'Asia/Kolkata',
        countryCode: 'IN',
      };

      const res = await fetch(`${baseUrl}/api/v1/institution-applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      expect(res.status).toBe(201);
      const json = await res.json();

      expect(json.institution.name).toBe('Apex Institute of Technology');
      expect(json.institution.slug).toBe('apex-tech');
      expect(json.institution.status).toBe(InstitutionStatus.PENDING_VERIFICATION);
      expect(json.institution.contactEmail).toBe('registrar@apex.edu');

      // Verifies domain normalization (strips https:// and trailing /)
      expect(json.domain.domain).toBe('apex.edu');
      expect(json.domain.status).toBe(DomainVerificationStatus.PENDING);
      expect(json.domain.verificationToken).toHaveLength(32);
      expect(json.domain.challengeRecord).toBe('_skillswap-challenge.apex.edu');
      expect(json.domain.challengeValue).toBe(
        `skillswap-domain-verification=${json.domain.verificationToken}`
      );

      createdInstitutionId = json.institution.id;
      verificationToken = json.domain.verificationToken;
    });

    it('Step 1.1 (Edge Case): Rejects duplicate institution slug with 409 Conflict (RFC 7807)', async () => {
      const duplicatePayload = {
        name: 'Apex Duplicate College',
        slug: 'apex-tech', // Duplicate slug
        domain: 'https://apex-tech.edu/',
        contactEmail: 'other@apex.edu',
      };

      const res = await fetch(`${baseUrl}/api/v1/institution-applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(duplicatePayload),
      });

      expect(res.status).toBe(409);
      expect(res.headers.get('content-type')).toContain('application/problem+json');

      const problem = await res.json();
      expect(problem.status).toBe(409);
      expect(problem.type).toBe('https://tools.ietf.org/html/rfc7807');
      expect(problem.detail).toContain("Institution slug 'apex-tech' is already registered");
    });

    it('Step 2: POST /api/v1/institutions/:id/domains/verification regenerates 32-char challenge token', async () => {
      const res = await fetch(
        `${baseUrl}/api/v1/institutions/${createdInstitutionId}/domains/verification`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }
      );

      expect(res.status).toBe(200);
      const json = await res.json();

      expect(json.domain).toBe('apex.edu');
      expect(json.verificationToken).toHaveLength(32);
      expect(json.challengeRecord).toBe('_skillswap-challenge.apex.edu');
      expect(json.challengeValue).toBe(`skillswap-domain-verification=${json.verificationToken}`);

      // Update active verification token for subsequent verification
      verificationToken = json.verificationToken;
    });

    it('Step 2.1 (Edge Case): Rejects confirmation if DNS TXT record is missing (400 Bad Request)', async () => {
      mockDnsResolver.resolveTxt.mockRejectedValueOnce(
        new Error('queryTxt ENOTFOUND _skillswap-challenge.apex.edu')
      );

      const res = await fetch(
        `${baseUrl}/api/v1/institutions/${createdInstitutionId}/domains/verification/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ domain: 'apex.edu' }),
        }
      );

      expect(res.status).toBe(400);
      expect(res.headers.get('content-type')).toContain('application/problem+json');
      const problem = await res.json();
      expect(problem.detail).toContain('not found or could not be resolved');
    });

    it('Step 2.2 (Edge Case): Rejects confirmation if DNS challenge token does not match (400 Bad Request)', async () => {
      mockDnsResolver.resolveTxt.mockResolvedValueOnce([
        ['skillswap-domain-verification=incorrect-random-token-here'],
      ]);

      const res = await fetch(
        `${baseUrl}/api/v1/institutions/${createdInstitutionId}/domains/verification/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ domain: 'apex.edu' }),
        }
      );

      expect(res.status).toBe(400);
      const problem = await res.json();
      expect(problem.detail).toContain('did not match expected challenge');
    });

    it('Step 3: POST /api/v1/institutions/:id/domains/verification/confirm verifies domain on matching DNS TXT', async () => {
      // Mock DNS TXT record match
      mockDnsResolver.resolveTxt.mockResolvedValueOnce([
        [`skillswap-domain-verification=${verificationToken}`],
      ]);

      const res = await fetch(
        `${baseUrl}/api/v1/institutions/${createdInstitutionId}/domains/verification/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ domain: 'apex.edu' }),
        }
      );

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.domain.status).toBe(DomainVerificationStatus.VERIFIED);
      expect(json.domain.verifiedAt).toBeTruthy();
    });

    it('Step 4: POST /api/v1/institutions/:id/admin-invites dispatches invite email with expiring token', async () => {
      const res = await fetch(
        `${baseUrl}/api/v1/institutions/${createdInstitutionId}/admin-invites`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'PrimaryAdmin@Apex.Edu' }),
        }
      );

      expect(res.status).toBe(201);
      const json = await res.json();

      expect(json.success).toBe(true);
      expect(json.email).toBe('primaryadmin@apex.edu');
      expect(json.rawToken).toHaveLength(64); // 32 bytes hex
      expect(json.inviteUrl).toContain(json.rawToken);

      // Verify email was sent via MailService
      expect(mockMailService.sendAdminInviteEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'primaryadmin@apex.edu',
          institutionName: 'Apex Institute of Technology',
          inviteUrl: expect.stringContaining(json.rawToken),
        })
      );

      adminInviteRawToken = json.rawToken;
    });

    it('Step 4.1 (Edge Case): Rejects expired token (> 48 hours) with 410 Gone', async () => {
      const expiredRawToken = 'aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899';
      const expiredTokenHash = crypto.createHash('sha256').update(expiredRawToken).digest('hex');

      db.adminInvites.set('expired-invite-id', {
        id: 'expired-invite-id',
        institutionId: createdInstitutionId,
        email: 'expired@apex.edu',
        tokenHash: expiredTokenHash,
        role: MemberRole.INSTITUTION_ADMIN,
        expiresAt: new Date(Date.now() - 60000), // Expired 1 min ago
        acceptedAt: null,
      });

      const res = await fetch(`${baseUrl}/api/v1/setup/admin-invite/${expiredRawToken}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Expired Admin',
          password: 'Password1234!',
        }),
      });

      expect(res.status).toBe(410);
      expect(res.headers.get('content-type')).toContain('application/problem+json');
      const problem = await res.json();
      expect(problem.status).toBe(410);
      expect(problem.detail).toContain('Invitation token has expired');
    });

    it('Step 5: POST /api/v1/setup/admin-invite/:token/accept claims tenant, sets PILOT_ACTIVE, and returns session cookie', async () => {
      const res = await fetch(
        `${baseUrl}/api/v1/setup/admin-invite/${adminInviteRawToken}/accept`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Dr. Katherine Johnson',
            password: 'SpaceCalculation2026!',
          }),
        }
      );

      expect(res.status).toBe(200);

      // Verify Set-Cookie header contains session_token
      const setCookie = res.headers.get('set-cookie');
      expect(setCookie).toBeTruthy();
      expect(setCookie).toContain('session_token=');
      expect(setCookie?.toLowerCase()).toContain('httponly');

      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.token).toBeTruthy();
      expect(json.user.email).toBe('primaryadmin@apex.edu');
      expect(json.user.displayName).toBe('Dr. Katherine Johnson');
      expect(json.institution.status).toBe(InstitutionStatus.PILOT_ACTIVE);
      expect(json.membership.role).toBe(MemberRole.INSTITUTION_ADMIN);

      adminSessionToken = json.token;

      // Verify AuditLog captured tenant activation
      const activationLog = db.auditLogs.find((l) => l.action === 'TENANT_ACTIVATED');
      expect(activationLog).toBeDefined();
      expect(activationLog.institutionId).toBe(createdInstitutionId);
      expect(activationLog.targetType).toBe('INSTITUTION');
      expect(activationLog.metadata.status).toBe(InstitutionStatus.PILOT_ACTIVE);
    });

    it('Step 5.1 (Edge Case): Re-submitting already accepted token rejects with 410 Gone', async () => {
      const res = await fetch(
        `${baseUrl}/api/v1/setup/admin-invite/${adminInviteRawToken}/accept`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Attempt Duplicate',
            password: 'Password1234!',
          }),
        }
      );

      expect(res.status).toBe(410);
      const problem = await res.json();
      expect(problem.detail).toContain('Invitation token has already been accepted');
    });

    it('Step 6: Verified admin has a valid session token and session cookie', async () => {
      expect(adminSessionToken).toBeTruthy();
      expect(typeof adminSessionToken).toBe('string');

      // Verify session token can authenticate via Bearer header
      const res = await fetch(`${baseUrl}/api/students`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${adminSessionToken}`,
        },
      });

      // Endpoint should not reject with 401 Unauthorized
      expect(res.status).not.toBe(401);
    });
  });
});
