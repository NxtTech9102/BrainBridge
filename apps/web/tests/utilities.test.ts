import { describe, expect, it } from 'vitest';

import { buildAliasRedirectUrl } from '../src/app/auth-redirect';
import { buildAuthHref, getSafeRedirectPath } from '../src/lib/redirects';
import { getErrorMessage } from '../src/utils/errors';
import { generateSwapRoadmap } from '../src/utils/roadmapGenerator';

describe('errors utility', () => {
  it('extracts message from Error, string, and object payloads', () => {
    expect(getErrorMessage(new Error('Boom'))).toBe('Boom');
    expect(getErrorMessage('Direct failure')).toBe('Direct failure');
    expect(getErrorMessage({ message: 'Object error' })).toBe('Object error');
  });

  it('falls back safely when error is empty or malformed', () => {
    expect(getErrorMessage(null, 'Fallback')).toBe('Fallback');
    expect(getErrorMessage({ message: '   ' }, 'Fallback')).toBe('Fallback');
  });
});

describe('redirects utility', () => {
  it('allows relative paths and blocks protocol-relative or external URLs', () => {
    expect(getSafeRedirectPath('/students/123')).toBe('/students/123');
    expect(getSafeRedirectPath('//evil.com', '/')).toBe('/');
    expect(getSafeRedirectPath('https://evil.com', '/')).toBe('/');
    expect(getSafeRedirectPath(undefined, '/students')).toBe('/students');
  });

  it('builds auth hrefs while safely preserving redirect targets', () => {
    expect(buildAuthHref('/sign-up', '/students/42')).toBe(
      '/sign-up?redirect=%2Fstudents%2F42'
    );
    expect(buildAuthHref('/sign-in', '/')).toBe('/sign-in');
    expect(buildAuthHref('/claim-account', 'https://evil.com')).toBe(
      '/claim-account'
    );
    expect(buildAuthHref('/sign-in', '//evil.com')).toBe('/sign-in');
  });

  it('resolves /login and /signup alias redirects while forwarding ?redirect or ?callbackUrl', () => {
    expect(buildAliasRedirectUrl('/sign-in', {})).toBe('/sign-in');
    expect(
      buildAliasRedirectUrl('/sign-in', { redirect: '/students/42' })
    ).toBe('/sign-in?redirect=%2Fstudents%2F42');
    expect(
      buildAliasRedirectUrl('/sign-up', { callbackUrl: '/requests' })
    ).toBe('/sign-up?redirect=%2Frequests');
    expect(
      buildAliasRedirectUrl('/sign-in', { redirect: 'https://evil.com' })
    ).toBe('/sign-in');
  });
});

describe('roadmapGenerator', () => {
  it('creates a 3-session syllabus matching mutual skills', () => {
    const sessions = generateSwapRoadmap(
      { name: 'Maya', teachSkills: ['Figma'], learnSkills: ['TypeScript'] },
      { name: 'Liam', teachSkills: ['TypeScript'], learnSkills: ['Figma'] }
    );

    expect(sessions).toHaveLength(3);
    expect(sessions[0]?.goals.join(' ')).toContain('Figma');
    expect(sessions[0]?.goals.join(' ')).toContain('TypeScript');
  });

  it('uses sensible defaults when participants are missing', () => {
    const sessions = generateSwapRoadmap(null, null);
    expect(sessions).toHaveLength(3);
    expect(sessions[0]?.deliverable).toContain('Technical Skill');
  });
});
