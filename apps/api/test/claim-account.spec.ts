import { ForbiddenException, ConflictException, BadRequestException } from '@nestjs/common';
import { AuthService } from '../src/modules/auth/auth.service';

describe('AuthService - Dual-Binding College ID Whitelist', () => {
  let authService: AuthService;
  let mockPrisma: any;
  let mockMailService: any;

  beforeEach(() => {
    mockPrisma = {
      institution: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
      },
      rosterRecord: {
        findFirst: jest.fn(),
        updateMany: jest.fn(),
      },
      otpRecord: {
        create: jest.fn(),
        findFirst: jest.fn(),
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
      creditAccount: {
        upsert: jest.fn(),
      },
      auditLog: {
        create: jest.fn(),
      },
      $transaction: jest.fn((cb) => cb(mockPrisma)),
    };

    mockMailService = {
      sendOtpEmail: jest.fn().mockResolvedValue({ success: true }),
    };

    authService = new AuthService(mockPrisma, mockMailService);
  });

  it('should reject a student whose ID or email is NOT on the college roster', async () => {
    mockPrisma.institution.findFirst.mockResolvedValue({ id: 'inst-1', name: 'Apex College', slug: 'apex' });
    mockPrisma.rosterRecord.findFirst.mockResolvedValue(null);

    await expect(
      authService.claimAccountLookup({
        institutionSlug: 'apex',
        studentId: 'UNKNOWN-ROLL-999',
        email: 'outsider@gmail.com',
      })
    ).rejects.toThrow(ForbiddenException);
  });

  it('should reject a student whose enrollment is WITHDRAWN', async () => {
    mockPrisma.institution.findFirst.mockResolvedValue({ id: 'inst-1', name: 'Apex College', slug: 'apex' });
    mockPrisma.rosterRecord.findFirst.mockResolvedValue({
      id: 'roster-1',
      externalRosterId: '2024CS042',
      emailNormalized: 'student@college.edu',
      fullName: 'John Doe',
      enrolmentStatus: 'WITHDRAWN',
    });

    await expect(
      authService.claimAccountLookup({
        institutionSlug: 'apex',
        studentId: '2024CS042',
        email: 'student@college.edu',
      })
    ).rejects.toThrow(ForbiddenException);
  });

  it('should reject an account claim if the Student ID was already claimed', async () => {
    mockPrisma.institution.findFirst.mockResolvedValue({ id: 'inst-1', name: 'Apex College', slug: 'apex' });
    mockPrisma.rosterRecord.findFirst.mockResolvedValue({
      id: 'roster-1',
      externalRosterId: '2024CS042',
      emailNormalized: 'student@college.edu',
      fullName: 'John Doe',
      enrolmentStatus: 'ENROLLED',
      userId: 'user-already-claimed',
    });

    await expect(
      authService.claimAccountLookup({
        institutionSlug: 'apex',
        studentId: '2024CS042',
        email: 'student@college.edu',
      })
    ).rejects.toThrow(ConflictException);
  });

  it('should successfully match an enrolled student on the roster and return verification details', async () => {
    mockPrisma.institution.findFirst.mockResolvedValue({ id: 'inst-1', name: 'Apex College', slug: 'apex' });
    mockPrisma.rosterRecord.findFirst.mockResolvedValue({
      id: 'roster-1',
      externalRosterId: '2024CS042',
      emailNormalized: 'student@college.edu',
      fullName: 'John Doe',
      courseId: 'B.Tech CS',
      departmentId: 'Computer Science',
      enrolmentStatus: 'ENROLLED',
      userId: null,
    });

    const result = await authService.claimAccountLookup({
      institutionSlug: 'apex',
      studentId: '2024CS042',
      email: 'student@college.edu',
    });

    expect(result.success).toBe(true);
    expect(result.studentName).toBe('John Doe');
    expect(result.studentId).toBe('2024CS042');
    expect(result.course).toBe('B.Tech CS');
  });

  it('should reject OTP verification if code is invalid or expired', async () => {
    mockPrisma.otpRecord.findFirst.mockResolvedValue(null);

    await expect(
      authService.claimAccountVerify({
        institutionSlug: 'apex',
        studentId: '2024CS042',
        email: 'student@college.edu',
        otp: '000000',
      })
    ).rejects.toThrow(BadRequestException);
  });
});
