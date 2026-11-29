import { describe, expect, it } from 'vitest';

import {
  INITIAL_GUIDE_REPLY,
  getContextAreaLabel,
  getContextPrompts,
  resolveGuideQuery,
} from '../src/utils/campusGuideKnowledge';

describe('campusGuideKnowledge', () => {
  it('returns route-aware prompts for key campus pages', () => {
    const studentPrompts = getContextPrompts('/students');
    expect(studentPrompts.map((p) => p.id)).toContain('students-match');

    const requestPrompts = getContextPrompts('/requests');
    expect(requestPrompts.map((p) => p.id)).toContain('requests-docs');

    const profilePrompts = getContextPrompts('/profile');
    expect(profilePrompts.map((p) => p.id)).toContain('profile-badge');

    const authPrompts = getContextPrompts('/claim-account');
    expect(authPrompts.map((p) => p.id)).toContain('auth-claim');
  });

  it('returns human-readable context area labels', () => {
    expect(getContextAreaLabel('/students/abc')).toBe('Student Profile');
    expect(getContextAreaLabel('/requests')).toBe('My Requests & Study Rooms');
    expect(getContextAreaLabel('/')).toBe('Home');
  });

  it('resolves document, claim-account, and match queries to real deep links', () => {
    const docsReply = resolveGuideQuery('Where can I find shared notes and roadmaps?');
    expect(docsReply.links.some((l) => l.href === '/requests')).toBe(true);

    const claimReply = resolveGuideQuery('How do I verify my college roll number?');
    expect(claimReply.links.some((l) => l.href === '/claim-account')).toBe(true);

    const matchReply = resolveGuideQuery('How does match score filter work?');
    expect(matchReply.links.some((l) => l.href === '/students')).toBe(true);
  });

  it('handles blank and unknown queries cleanly with fallback routes', () => {
    expect(resolveGuideQuery('   ')).toEqual(INITIAL_GUIDE_REPLY);

    const unknownReply = resolveGuideQuery('completely unrelated gibberish xyz');
    expect(unknownReply.links.length).toBeGreaterThanOrEqual(4);
    expect(unknownReply.steps.length).toBeGreaterThan(0);
  });
});
