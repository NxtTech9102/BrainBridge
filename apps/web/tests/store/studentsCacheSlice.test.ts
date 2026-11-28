import { afterEach, describe, expect, it, vi } from 'vitest';

import { makeStore } from '../../src/store';
import {
  clearStudentsCache,
  fetchStudentById,
  fetchStudents,
  isStudentsCacheStale,
  setStudentsCache,
  STUDENTS_CACHE_TTL_MS,
  upsertStudentCache,
} from '../../src/store/studentsCacheSlice';
import type { Student } from '../../src/types';

const sampleStudent: Student = {
  _id: 's1',
  id: 's1',
  name: 'Maya Lin',
  email: 'maya@campus.edu',
  course: 'Design',
  bio: 'UI/UX enthusiast',
  teachSkills: ['Figma'],
  learnSkills: ['TypeScript'],
};

describe('studentsCacheSlice', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('indexes students by id and upserts updates cleanly', () => {
    const store = makeStore();
    store.dispatch(setStudentsCache([sampleStudent]));

    expect(store.getState().studentsCache.items).toHaveLength(1);
    expect(store.getState().studentsCache.byId.s1?.name).toBe('Maya Lin');

    store.dispatch(
      upsertStudentCache({
        ...sampleStudent,
        name: 'Maya L.',
      })
    );
    expect(store.getState().studentsCache.items).toHaveLength(1);
    expect(store.getState().studentsCache.byId.s1?.name).toBe('Maya L.');

    store.dispatch(clearStudentsCache());
    expect(store.getState().studentsCache.items).toEqual([]);
    expect(store.getState().studentsCache.byId).toEqual({});
  });

  it('checks TTL staleness accurately', () => {
    const now = 1_000_000;
    expect(isStudentsCacheStale(null, now)).toBe(true);
    expect(isStudentsCacheStale(now - 5_000, now)).toBe(false);
    expect(isStudentsCacheStale(now - STUDENTS_CACHE_TTL_MS - 1, now)).toBe(
      true
    );
  });

  it('skips redundant fetch when cache is fresh unless forced, and fetches single student by id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, students: [sampleStudent] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const store = makeStore();
    await store.dispatch(fetchStudents(undefined));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Cache is fresh -> second non-forced dispatch should not call fetch
    await store.dispatch(fetchStudents(undefined));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Forced refresh should call fetch again
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, students: [sampleStudent] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    await store.dispatch(fetchStudents({ force: true }));
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Fetch single student not yet in cache
    const secondStudent: Student = {
      ...sampleStudent,
      _id: 's2',
      id: 's2',
      name: 'Liam Chen',
    };
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, student: secondStudent }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    await store.dispatch(fetchStudentById({ studentId: 's2' }));
    expect(store.getState().studentsCache.byId.s2?.name).toBe('Liam Chen');
  });
});
