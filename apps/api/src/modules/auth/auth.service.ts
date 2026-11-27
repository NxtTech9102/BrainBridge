import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { MailService } from '../mail/mail.service';

export interface ClaimAccountLookupInput {
  institutionSlug: string;
  studentId: string;
  email: string;
}

export interface ClaimAccountVerifyInput extends ClaimAccountLookupInput {
  otp: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService
  ) {}

  generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  generateSessionToken(userId: string): string {
    const payload = `${userId}:${Date.now()}:${crypto.randomBytes(16).toString('hex')}`;
    const secret = process.env.SESSION_SECRET || 'dev-insecure-secret-key-32-chars-long!';
    const hmac = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    return Buffer.from(`${payload}:${hmac}`).toString('base64');
  }

  verifySessionToken(token: string): string | null {
    try {
      const decoded = Buffer.from(token, 'base64').toString('utf-8');
      const parts = decoded.split(':');
      if (parts.length !== 4) return null;
      const [userId, timestamp, salt, signature] = parts;
      const payload = `${userId}:${timestamp}:${salt}`;
      const secret = process.env.SESSION_SECRET || 'dev-insecure-secret-key-32-chars-long!';
      const expectedHmac = crypto.createHmac('sha256', secret).update(payload).digest('hex');

      if (crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedHmac))) {
        return userId;
      }
      return null;
    } catch {
      return null;
    }
  }

  async sendVerificationOtp(email: string, type: string = 'email-verification') {
    const normalizedEmail = email.trim().toLowerCase();
    const otp = this.generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await this.prisma.otpRecord.create({
      data: {
        email: normalizedEmail,
        otp,
        type,
        expiresAt,
      },
    });

    await this.mailService.sendOtpEmail({
      email: normalizedEmail,
      otp,
      type: type as any,
    });

    return { success: true, message: 'Verification code sent successfully' };
  }

  async verifyOtpAndSignIn(email: string, otp: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const now = new Date();

    const record = await this.prisma.otpRecord.findFirst({
      where: {
        email: normalizedEmail,
        otp: otp.trim(),
        consumedAt: null,
        expiresAt: { gte: now },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    // Mark code as consumed
    await this.prisma.otpRecord.update({
      where: { id: record.id },
      data: { consumedAt: now },
    });

    // Find or create User
    let user = await this.prisma.user.findUnique({
      where: { emailNormalized: normalizedEmail },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          emailNormalized: normalizedEmail,
          displayName: normalizedEmail.split('@')[0],
          accountStatus: 'ACTIVE',
        },
      });
    }

    const token = this.generateSessionToken(user.id);

    return {
      success: true,
      token,
      user: {
        id: user.id,
        email: user.emailNormalized,
        name: user.displayName,
      },
    };
  }

  /**
   * Dual-Binding Whitelist Lookup:
   * Verifies that the Student ID (Roll No) and registered Email match an active record
   * on the college's uploaded roster.
   */
  async claimAccountLookup(input: ClaimAccountLookupInput) {
    const slug = (input.institutionSlug || 'default').trim().toLowerCase();
    const studentId = input.studentId.trim();
    const normalizedEmail = input.email.trim().toLowerCase();

    // 1. Resolve institution
    let institution = await this.prisma.institution.findUnique({
      where: { slug },
    });

    // If specific slug not found in dev, resolve first active institution or create default
    if (!institution) {
      institution = await this.prisma.institution.findFirst();
    }

    if (!institution) {
      throw new NotFoundException(`College institution "${slug}" is not configured yet.`);
    }

    // 2. Query roster_records with institution isolation
    const rosterRecord = await this.prisma.rosterRecord.findFirst({
      where: {
        institutionId: institution.id,
        externalRosterId: {
          equals: studentId,
          mode: 'insensitive',
        },
        emailNormalized: normalizedEmail,
      },
    });

    if (!rosterRecord) {
      throw new ForbiddenException(
        'Your Student ID (Roll No) or email was not found on the enrolled college roster. Outsider access is restricted.'
      );
    }

    if (rosterRecord.enrolmentStatus !== 'ENROLLED') {
      throw new ForbiddenException(
        `Your enrollment status is currently marked as "${rosterRecord.enrolmentStatus}". Only currently enrolled students can access the campus exchange.`
      );
    }

    if (rosterRecord.userId) {
      throw new ConflictException(
        'This college Student ID has already been activated and claimed. Please sign in directly.'
      );
    }

    return {
      success: true,
      institutionId: institution.id,
      institutionName: institution.name,
      studentName: rosterRecord.fullName,
      studentId: rosterRecord.externalRosterId,
      course: rosterRecord.courseId || 'General',
      department: rosterRecord.departmentId || 'General',
    };
  }

  /**
   * Dispatches OTP strictly to the email address registered on the college's official roster.
   */
  async claimAccountSendOtp(input: ClaimAccountLookupInput) {
    const verifiedRoster = await this.claimAccountLookup(input);

    const otp = this.generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await this.prisma.otpRecord.create({
      data: {
        email: input.email.trim().toLowerCase(),
        otp,
        type: 'roster-claim',
        expiresAt,
      },
    });

    await this.mailService.sendOtpEmail({
      email: input.email.trim().toLowerCase(),
      otp,
      type: 'email-verification',
    });

    return {
      success: true,
      message: `A 6-digit verification code was sent to your registered college email.`,
      studentName: verifiedRoster.studentName,
      institutionName: verifiedRoster.institutionName,
    };
  }

  /**
   * Verifies dual-binding OTP, activates the student account, links to roster,
   * creates membership and initial wallet.
   */
  async claimAccountVerify(input: ClaimAccountVerifyInput) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const now = new Date();

    // 1. Verify OTP
    const otpRecord = await this.prisma.otpRecord.findFirst({
      where: {
        email: normalizedEmail,
        otp: input.otp.trim(),
        type: 'roster-claim',
        consumedAt: null,
        expiresAt: { gte: now },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      throw new BadRequestException('Invalid or expired verification code');
    }

    // 2. Re-validate roster status
    const verifiedRoster = await this.claimAccountLookup(input);

    // 3. Atomic execution
    const user = await this.prisma.$transaction(async (tx) => {
      // Mark OTP as consumed
      await tx.otpRecord.update({
        where: { id: otpRecord.id },
        data: { consumedAt: now },
      });

      // Find or create User
      let existingUser = await tx.user.findUnique({
        where: { emailNormalized: normalizedEmail },
      });

      if (!existingUser) {
        existingUser = await tx.user.create({
          data: {
            emailNormalized: normalizedEmail,
            displayName: verifiedRoster.studentName,
            course: verifiedRoster.course,
            studentId: verifiedRoster.studentId,
            accountStatus: 'ACTIVE',
          },
        });
      } else {
        existingUser = await tx.user.update({
          where: { id: existingUser.id },
          data: {
            displayName: verifiedRoster.studentName,
            course: verifiedRoster.course,
            studentId: verifiedRoster.studentId,
            accountStatus: 'ACTIVE',
          },
        });
      }

      // Link Roster Record to user
      await tx.rosterRecord.updateMany({
        where: {
          institutionId: verifiedRoster.institutionId,
          externalRosterId: verifiedRoster.studentId,
        },
        data: {
          userId: existingUser.id,
        },
      });

      // Create Membership
      await tx.membership.upsert({
        where: {
          institutionId_userId: {
            institutionId: verifiedRoster.institutionId,
            userId: existingUser.id,
          },
        },
        create: {
          institutionId: verifiedRoster.institutionId,
          userId: existingUser.id,
          role: 'STUDENT',
          status: 'ACTIVE',
        },
        update: {
          status: 'ACTIVE',
        },
      });

      // Initialize Credit Account
      await tx.creditAccount.upsert({
        where: {
          institutionId_userId: {
            institutionId: verifiedRoster.institutionId,
            userId: existingUser.id,
          },
        },
        create: {
          institutionId: verifiedRoster.institutionId,
          userId: existingUser.id,
          cachedBalance: 0,
          reservedBalance: 0,
        },
        update: {},
      });

      // Write Audit Log
      await tx.auditLog.create({
        data: {
          institutionId: verifiedRoster.institutionId,
          actorType: 'STUDENT',
          actorId: existingUser.id,
          action: 'STUDENT_ROSTER_CLAIM',
          targetType: 'ROSTER_RECORD',
          targetId: verifiedRoster.studentId,
          reason: 'Student activated official college ID via dual-binding OTP verification',
        },
      });

      return existingUser;
    });

    const token = this.generateSessionToken(user.id);

    return {
      success: true,
      token,
      user: {
        id: user.id,
        email: user.emailNormalized,
        name: user.displayName,
        course: user.course,
        studentId: user.studentId,
        isVerifiedCollegeStudent: true,
        institutionId: verifiedRoster.institutionId,
        institutionName: verifiedRoster.institutionName,
      },
    };
  }

  /**
   * Returns official verified institution badge details for campus supervisors and profile views.
   */
  async getInstitutionBadge(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        rosterRecords: true,
        memberships: {
          include: { institution: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const roster = user.rosterRecords?.[0];

    return {
      success: true,
      isVerifiedCollegeStudent: Boolean(user.studentId || roster),
      collegeStudentId: user.studentId || roster?.externalRosterId || null,
      studentName: user.displayName,
      enrolledCourse: roster?.courseId || user.course || 'General',
      enrolledDepartment: roster?.departmentId || 'General',
      enrolmentStatus: roster?.enrolmentStatus || 'ACTIVE',
      institutionName: user.memberships[0]?.institution?.name || 'College Campus',
      verifiedAt: roster?.updatedAt || user.createdAt,
    };
  }

  async getUserByToken(token: string) {
    const userId = this.verifySessionToken(token);
    if (!userId) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        rosterRecords: true,
        memberships: {
          include: { institution: true },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User account not found');
    }

    return user;
  }
}
