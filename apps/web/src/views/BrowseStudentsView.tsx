'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LayoutGrid, Users, Zap } from 'lucide-react';

import FilterPanel from '../components/FilterPanel';
import MosaicMiniEmblem from '../components/motion/MosaicMiniEmblem';
import SearchBar from '../components/SearchBar';
import SpeedMatchCard from '../components/SpeedMatchCard';
import StudentList from '../components/StudentList';
import { useAuth } from '../hooks/useAuth';
import useRequests from '../hooks/useRequests';
import useStudents from '../hooks/useStudents';
import type { Student } from '../types';
import { calculateMatchScore } from '../utils/matchScore';

const CATEGORY_CHIPS = [
  { label: 'All Skills', query: '' },
  { label: '💻 Tech & Code', query: 'web, react, python, javascript, node' },
  { label: '🎨 Design & UI/UX', query: 'figma, design, ui, ux, illustrator' },
  { label: '📐 Math & Science', query: 'calculus, statistics, physics, math' },
  { label: '🗣️ Languages', query: 'spanish, french, english, german, japanese' },
  { label: '💼 Career & Prep', query: 'interview, resume, consulting, leetcode' },
] as const;

export default function BrowseStudentsView() {
  const router = useRouter();
  const [speedIndex, setSpeedIndex] = useState(0);

  const {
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
    clearFilters,
  } = useStudents();

  const { isAuthenticated, hasProfile, profile } = useAuth();
  const { requests, sendRequest } = useRequests({ enabled: hasProfile });

  const requestedIds = hasProfile
    ? requests
        .filter((r) => {
          const senderId =
            typeof r.sender === 'object' ? r.sender._id : r.sender;
          return senderId === profile?._id;
        })
        .map((r) =>
          typeof r.recipient === 'object' ? r.recipient._id : r.recipient
        )
    : [];

  const matchScores: Record<string, number> = {};
  if (profile) {
    for (const student of filteredStudents) {
      const id = student._id || student.id;
      if (id !== profile._id) {
        matchScores[id] = calculateMatchScore(profile, student);
      }
    }
  }

  async function handleSendRequest(student: Student) {
    const id = student._id || student.id;
    if (!isAuthenticated) {
      router.push(
        `/sign-in?redirect=${encodeURIComponent(`/students/${id}`)}`
      );
      return;
    }

    if (!hasProfile) {
      router.push('/profile?redirect=/students');
      return;
    }

    try {
      await sendRequest({
        recipient: id,
        message: 'Hi! I would like to exchange skills with you.',
      });
    } catch {
      router.push(`/students/${id}`);
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 pb-10 pt-28 sm:px-6 sm:pt-32 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-semibold text-indigo-600 dark:text-indigo-400">
            SKILL EXCHANGE
          </p>
          <h1 className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            Browse Students
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-300">
            Find students to swap skills with. Filter by category, or try Speed
            Match mode.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'grid'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
            }`}
          >
            <LayoutGrid size={15} />
            Grid View
          </button>

          <button
            type="button"
            onClick={() => setViewMode('speed')}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'speed'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white'
            }`}
          >
            <Zap size={15} className="text-amber-300" />
            Speed Match
          </button>
        </div>
      </div>

      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORY_CHIPS.map((cat) => {
          const primaryToken = cat.query.split(',')[0] ?? '';
          const active =
            cat.query === ''
              ? search === ''
              : search.toLowerCase().includes(primaryToken);
          return (
            <button
              key={cat.label}
              type="button"
              onClick={() => {
                setSearch(cat.query === '' ? '' : primaryToken);
                setSpeedIndex(0);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="mb-4">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setSpeedIndex(0);
          }}
          placeholder="Search by name, course, or skill…"
        />
      </div>

      {viewMode === 'grid' && (
        <div className="mb-8">
          <FilterPanel
            courses={courses}
            skills={skills}
            selectedCourse={selectedCourse}
            selectedSkill={selectedSkill}
            onCourseChange={setSelectedCourse}
            onSkillChange={setSelectedSkill}
            onClear={clearFilters}
          />
        </div>
      )}

      {!loading && !error && (
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          {filteredStudents.length === 0
            ? 'No students match your filters.'
            : `${filteredStudents.length} student${filteredStudents.length !== 1 ? 's' : ''} found`}
        </p>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-3 py-20 text-gray-500">
          <MosaicMiniEmblem size="sm" />
          Loading students…
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 px-6 py-16 text-center dark:border-gray-700">
          <Users size={38} className="mx-auto text-gray-400" />
          <h2 className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
            No students found
          </h2>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            Try adjusting your search or clearing the filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Clear filters
          </button>
        </div>
      ) : viewMode === 'speed' ? (
        <SpeedMatchCard
          students={filteredStudents}
          currentIndex={speedIndex}
          onIndexChange={setSpeedIndex}
          matchScores={matchScores}
          requestedIds={requestedIds}
          onSendRequest={(s) => void handleSendRequest(s)}
          myProfile={profile}
        />
      ) : (
        <StudentList
          students={filteredStudents}
          matchScores={matchScores}
          requestedIds={requestedIds}
          onSendRequest={(s) => void handleSendRequest(s)}
        />
      )}
    </section>
  );
}
