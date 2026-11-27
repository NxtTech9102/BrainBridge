import { afterEach, describe, expect, it, vi } from 'vitest';

import { getStudentById, getStudents } from '../src/services/studentService';

describe('studentService', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('unwraps student list responses cleanly', async () => {
    const mockStudent = {
      _id: 'u1',
      id: 'u1',
      name: 'Alice',
      email: 'alice@campus.edu',
      course: 'CS',
      bio: '',
      teachSkills: ['React'],
      learnSkills: ['Python'],
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ success: true, students: [mockStudent] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      )
    );

    const students = await getStudents();
    expect(students).toEqual([mockStudent]);
  });

  it('throws clear errors on missing id or failed HTTP response', async () => {
    await expect(getStudentById('')).rejects.toThrow('Student ID is required.');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'Student not found' }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        })
      )
    );

    await expect(getStudents()).rejects.toThrow('Student not found');
  });
});
