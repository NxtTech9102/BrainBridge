import type {
  ClaimAccountLookupResponse,
  ClaimAccountParams,
  ClaimAccountSendOtpResponse,
  ClaimAccountVerifyParams,
  ClaimAccountVerifyResponse,
  InstitutionBadgeResponse,
} from '../types';
import { apiRequest } from './api';

export async function claimAccountLookup({
  institutionSlug,
  studentId,
  email,
}: ClaimAccountParams): Promise<ClaimAccountLookupResponse> {
  return apiRequest<ClaimAccountLookupResponse>('/auth/claim-account/lookup', {
    method: 'POST',
    body: JSON.stringify({
      institutionSlug: institutionSlug.trim(),
      studentId: studentId.trim(),
      email: email.trim().toLowerCase(),
    }),
  });
}

export async function claimAccountSendOtp({
  institutionSlug,
  studentId,
  email,
}: ClaimAccountParams): Promise<ClaimAccountSendOtpResponse> {
  return apiRequest<ClaimAccountSendOtpResponse>(
    '/auth/claim-account/send-otp',
    {
      method: 'POST',
      body: JSON.stringify({
        institutionSlug: institutionSlug.trim(),
        studentId: studentId.trim(),
        email: email.trim().toLowerCase(),
      }),
    }
  );
}

export async function claimAccountVerify({
  institutionSlug,
  studentId,
  email,
  otp,
}: ClaimAccountVerifyParams): Promise<ClaimAccountVerifyResponse> {
  return apiRequest<ClaimAccountVerifyResponse>('/auth/claim-account/verify', {
    method: 'POST',
    body: JSON.stringify({
      institutionSlug: institutionSlug.trim(),
      studentId: studentId.trim(),
      email: email.trim().toLowerCase(),
      otp: otp.trim(),
    }),
  });
}

export async function getInstitutionBadge(): Promise<InstitutionBadgeResponse> {
  return apiRequest<InstitutionBadgeResponse>('/auth/institution-badge', {
    method: 'GET',
  });
}
