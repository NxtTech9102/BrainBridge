import { describe, expect, it } from 'vitest';

import {
  calculateMatchScore,
  calculateOneWayMatch,
  getCommonSkills,
  getExchangeSkills,
} from '../src/utils/matchScore';

describe('matchScore utilities', () => {
  it('computes one-way and mutual match scores accurately', () => {
    const alice = {
      teachSkills: ['React', 'TypeScript'],
      learnSkills: ['Figma', 'UI/UX Design'],
    };
    const bob = {
      teachSkills: ['Figma', 'Illustrator'],
      learnSkills: ['React'],
    };

    expect(calculateOneWayMatch(alice, bob)).toBe(100);
    expect(calculateOneWayMatch(bob, alice)).toBe(50);
    expect(calculateMatchScore(alice, bob)).toBe(75);
  });

  it('handles empty, duplicate, and nullish skill inputs safely', () => {
    expect(calculateMatchScore(null, undefined)).toBe(0);
    expect(
      calculateOneWayMatch({ teachSkills: ['React'], learnSkills: [] }, { teachSkills: [], learnSkills: [] })
    ).toBe(0);
    expect(
      getCommonSkills(
        { teachSkills: [' Python ', 'python', 'SQL'], learnSkills: [] },
        { teachSkills: ['PYTHON', 'Go'], learnSkills: [] }
      )
    ).toEqual(['python']);
    expect(
      getExchangeSkills(
        { teachSkills: ['Node.js', 'Docker'], learnSkills: [] },
        { teachSkills: [], learnSkills: ['docker', 'Rust'] }
      )
    ).toEqual(['docker']);
  });
});
