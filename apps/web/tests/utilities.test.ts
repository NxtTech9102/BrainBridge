import { describe, expect, it } from 'vitest';

import { getErrorMessage } from '../src/utils/errors';
import { getSafeRedirectPath } from '../src/lib/redirects';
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
