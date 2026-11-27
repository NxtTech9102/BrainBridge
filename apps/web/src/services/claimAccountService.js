import { apiRequest } from './api';

/**
 * Checks if the student roll number/ID exists on the official college roster.
 *
 * @param {{ institutionSlug: string, studentId: string, email: string }} params
 */
export async function claimAccountLookup({ institutionSlug, studentId, email }) {
  return apiRequest('/auth/claim-account/lookup', {
    method: 'POST',
    body: JSON.stringify({
      institutionSlug: institutionSlug.trim(),
      studentId: studentId.trim(),
      email: email.trim().toLowerCase(),
    }),
  });
}

/**
 * Triggers sending of the 6-digit dual-binding verification OTP to the student's official email.
 *
 * @param {{ institutionSlug: string, studentId: string, email: string }} params
 */
export async function claimAccountSendOtp({ institutionSlug, studentId, email }) {
  return apiRequest('/auth/claim-account/send-otp', {
    method: 'POST',
    body: JSON.stringify({
      institutionSlug: institutionSlug.trim(),
      studentId: studentId.trim(),
      email: email.trim().toLowerCase(),
    }),
  });
}

/**
 * Verifies the OTP and activates the student's college-linked account.
 *
 * @param {{ institutionSlug: string, studentId: string, email: string, otp: string }} params
 */
export async function claimAccountVerify({ institutionSlug, studentId, email, otp }) {
  return apiRequest('/auth/claim-account/verify', {
    method: 'POST',
    body: JSON.stringify({
      institutionSlug: institutionSlug.trim(),
      studentId: studentId.trim(),
      email: email.trim().toLowerCase(),
      otp: otp.trim(),
    }),
  });
}

/**
 * Retrieves the verified college badge and enrolled course info for the authenticated user.
 */
export async function getInstitutionBadge() {
  return apiRequest('/auth/institution-badge', {
    method: 'GET',
  });
}
