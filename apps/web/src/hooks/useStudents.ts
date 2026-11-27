'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { getStudents } from '../services/studentService';
import type { Student } from '../types';
import { getErrorMessage } from '../utils/errors';

export interface UseStudentsResult {
  students: Student[];
  filteredStudents: Student[];
  courses: string[];
  skills: string[];
  search: string;
  setSearch: (value: string) => void;
  selectedCourse: string;
  setSelectedCourse: (value: string) => void;
  selectedSkill: string;
  setSelectedSkill: (value: string) => void;
  loading: boolean;
  error: string;
  refreshStudents: () => Promise<void>;
  clearFilters: () => void;
}

export default function useStudents(): UseStudentsResult {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getStudents();
      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load students.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await getStudents();
        if (!cancelled) {
          setStudents(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Failed to load students.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const courses = useMemo(
    () => [
      ...new Set(
        students.map((s) => s.course).filter((course): course is string => Boolean(course))
      ),
    ],
    [students]
  );

  const skills = useMemo(() => {
    const all = students.flatMap((s) => [
      ...(s.teachSkills.length ? s.teachSkills : (s.skillsToTeach ?? [])),
      ...(s.learnSkills.length ? s.learnSkills : (s.skillsToLearn ?? [])),
    ]);
    return [...new Set(all)].sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students.filter((student) => {
      const teachSkills = student.teachSkills.length
        ? student.teachSkills
        : (student.skillsToTeach ?? []);
      const learnSkills = student.learnSkills.length
        ? student.learnSkills
        : (student.skillsToLearn ?? []);

      const matchesSearch =
        !query ||
        [student.name, student.course, student.bio, ...teachSkills, ...learnSkills]
          .filter((value): value is string => Boolean(value))
          .some((v) => v.toLowerCase().includes(query));

      const matchesCourse =
        !selectedCourse || student.course === selectedCourse;

      const matchesSkill =
        !selectedSkill ||
        [...teachSkills, ...learnSkills].some(
          (sk) => sk.toLowerCase() === selectedSkill.toLowerCase()
        );

      return matchesSearch && matchesCourse && matchesSkill;
    });
  }, [students, search, selectedCourse, selectedSkill]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setSelectedCourse('');
    setSelectedSkill('');
  }, []);

  return {
    students,
    filteredStudents,
    courses,
    skills,
    search,
    setSearch,
    selectedCourse,
    setSelectedCourse,
    selectedSkill,
    setSelectedSkill,
    loading,
    error,
    refreshStudents: fetchStudents,
    clearFilters,
  };
}
