export interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  course?: string | null;
  studentId?: string | null;
  isVerifiedCollegeStudent?: boolean;
  role?: string;
}

export interface AuthSessionToken {
  id?: string;
  userId?: string;
  token?: string;
  expiresAt?: string | Date;
}

export interface AuthSessionData {
  session?: AuthSessionToken | null;
  user?: AuthUser | null;
}

export interface ClaimAccountParams {
  institutionSlug: string;
  studentId: string;
  email: string;
}

export interface ClaimAccountVerifyParams extends ClaimAccountParams {
  otp: string;
}

export interface ClaimAccountLookupResponse {
  success: boolean;
  institutionId: string;
  institutionName: string;
  studentName: string;
  studentId: string;
  course: string;
  department: string;
}

export interface ClaimAccountSendOtpResponse {
  success: boolean;
  message: string;
  studentName: string;
  institutionName: string;
}

export interface ClaimAccountVerifyResponse {
  success: boolean;
  token?: string;
  user?: AuthUser;
}

export interface InstitutionBadgeResponse {
  success: boolean;
  isVerifiedCollegeStudent: boolean;
  collegeStudentId?: string | null;
  institutionName?: string | null;
  course?: string | null;
  department?: string | null;
}
