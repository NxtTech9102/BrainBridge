import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';

@ApiTags('Auth')
@SetMetadata('isPublic', true)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('email-otp/send-verification-otp')
  @ApiOperation({ summary: 'Send email verification OTP' })
  async sendOtp(@Body() body: { email: string; type?: string }) {
    return this.authService.sendVerificationOtp(body.email, body.type);
  }

  @Post('email-otp/verify-email')
  @ApiOperation({ summary: 'Verify email OTP' })
  async verifyOtp(
    @Body() body: { email: string; otp: string },
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this.authService.verifyOtpAndSignIn(body.email, body.otp);

    // Set secure cookie
    res.cookie('session_token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return result;
  }

  @Post('claim-account/lookup')
  @ApiOperation({ summary: 'Lookup College Student ID on official roster' })
  async claimLookup(@Body() body: { institutionSlug: string; studentId: string; email: string }) {
    return this.authService.claimAccountLookup(body);
  }

  @Post('claim-account/send-otp')
  @ApiOperation({ summary: 'Send Dual-Binding verification OTP to registered college email' })
  async claimSendOtp(@Body() body: { institutionSlug: string; studentId: string; email: string }) {
    return this.authService.claimAccountSendOtp(body);
  }

  @Post('claim-account/verify')
  @ApiOperation({ summary: 'Verify OTP and activate college student account' })
  async claimVerify(
    @Body() body: { institutionSlug: string; studentId: string; email: string; otp: string },
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this.authService.claimAccountVerify(body);

    res.cookie('session_token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return result;
  }

  @Get('institution-badge')
  @ApiOperation({ summary: 'Get student verified college badge and roll number' })
  async getInstitutionBadge(@Req() req: Request) {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.substring(7).trim()
      : req.cookies?.session_token;

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }
    const userId = this.authService.verifySessionToken(token);
    if (!userId) {
      throw new UnauthorizedException('Invalid or expired session');
    }
    return this.authService.getInstitutionBadge(userId);
  }

  @Post('sign-in/email')
  @ApiOperation({ summary: 'Sign in with email and OTP trigger' })
  async signIn(@Body() body: { email: string }) {
    await this.authService.sendVerificationOtp(body.email, 'sign-in');
    return { success: true, message: 'OTP sent to your email address' };
  }

  @Post('sign-up/email')
  @ApiOperation({ summary: 'Sign up with email and name' })
  async signUp(@Body() body: { email: string; name?: string }) {
    await this.authService.sendVerificationOtp(body.email, 'email-verification');
    return { success: true, message: 'OTP sent to your email address' };
  }

  @Get('get-session')
  @ApiOperation({ summary: 'Get currently authenticated session' })
  async getSession(@Req() req: Request) {
    const authHeader = req.headers.authorization;
    let token: string | undefined = undefined;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (req.cookies?.session_token) {
      token = req.cookies.session_token;
    }

    if (!token) {
      return { session: null, user: null };
    }

    try {
      const user = await this.authService.getUserByToken(token);
      return {
        session: {
          id: `session-${user.id}`,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        },
        user: {
          id: user.id,
          email: user.emailNormalized,
          name: user.displayName,
          course: user.course,
          studentId: user.studentId,
          isVerifiedCollegeStudent: Boolean(user.studentId || user.rosterRecords?.length > 0),
          role: user.memberships[0]?.role || 'student',
        },
      };
    } catch {
      return { session: null, user: null };
    }
  }

  @Post('sign-out')
  @ApiOperation({ summary: 'Sign out and clear session cookie' })
  async signOut(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('session_token');
    return { success: true, message: 'Signed out successfully' };
  }
}
