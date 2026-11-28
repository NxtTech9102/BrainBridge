'use client';

import { useCallback, useEffect, useMemo } from 'react';

import { useAppDispatch, useAppSelector } from '../store';
import {
  clearBrowseFilters,
  setBrowseViewMode,
  setSearch as setSearchAction,
  setSelectedCourse as setSelectedCourseAction,
  setSelectedSkill as setSelectedSkillAction,
  type BrowseViewMode,
} from '../store/preferencesSlice';
import { fetchStudentById, fetchStudents } from '../store/studentsCacheSlice';
import type { Student } from '../types';

export interface UseStudentsOptions {
  loadList?: boolean;
}

export interface UseStudentsResult {
  students: Student[];
  byId: Record<string, Student>;
  filteredStudents: Student[];
  courses: string[];
  skills: string[];
  search: string;
  setSearch: (value: string) => void;
  selectedCourse: string;
  setSelectedCourse: (value: string) => void;
  selectedSkill: string;
  setSelectedSkill: (value: string) => void;
  viewMode: BrowseViewMode;
  setViewMode: (mode: BrowseViewMode) => void;
  loading: boolean;
  error: string;
  refreshStudents: () => Promise<void>;
  loadStudentById: (studentId: string) => Promise<void>;
  clearFilters: () => void;
}

export default function useStudents({
  loadList = true,
}: UseStudentsOptions = {}): UseStudentsResult {
  const dispatch = useAppDispatch();

  const students = useAppSelector((state) => state.studentsCache.items);
  const byId = useAppSelector((state) => state.studentsCache.byId);
  const storeLoading = useAppSelector((state) => state.studentsCache.loading);
  const error = useAppSelector((state) => state.studentsCache.error);

  const search = useAppSelector((state) => state.preferences.search);
  const selectedCourse = useAppSelector(
    (state) => state.preferences.selectedCourse
  );
  const selectedSkill = useAppSelector(
    (state) => state.preferences.selectedSkill
  );
  const viewMode = useAppSelector(
    (state) => state.preferences.browseViewMode
  );

  useEffect(() => {
    if (!loadList) return;
    void dispatch(fetchStudents(undefined));
  }, [dispatch, loadList]);

  const refreshStudents = useCallback(async () => {
    await dispatch(fetchStudents({ force: true }));
  }, [dispatch]);

  const loadStudentById = useCallback(
    async (studentId: string) => {
      if (!studentId) return;
      await dispatch(fetchStudentById({ studentId }));
    },
    [dispatch]
  );

  const setSearch = useCallback(
    (value: string) => {
      dispatch(setSearchAction(value));
    },
    [dispatch]
  );

  const setSelectedCourse = useCallback(
    (value: string) => {
      dispatch(setSelectedCourseAction(value));
    },
    [dispatch]
  );

  const setSelectedSkill = useCallback(
    (value: string) => {
      dispatch(setSelectedSkillAction(value));
    },
    [dispatch]
  );

  const setViewMode = useCallback(
    (mode: BrowseViewMode) => {
      dispatch(setBrowseViewMode(mode));
    },
    [dispatch]
  );

  const clearFilters = useCallback(() => {
    dispatch(clearBrowseFilters());
  }, [dispatch]);

  const courses = useMemo(
    () => [
      ...new Set(
        students
          .map((s) => s.course)
          .filter((course): course is string => Boolean(course))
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

  const loading = loadList && students.length === 0 && storeLoading;

  return {
    students,
    byId,
    filteredStudents,
    courses,
    skills,
    search,
    setSearch,
    selectedCourse,
    setSelectedCourse,
    selectedSkill,
    setSelectedSkill,
    viewMode,
    setViewMode,
    loading,
    error,
    refreshStudents,
    loadStudentById,
    clearFilters,
  };
}
