import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { MailService } from '../mail/mail.service';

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
      // Create user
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

  async getUserByToken(token: string) {
    const userId = this.verifySessionToken(token);
    if (!userId) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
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
