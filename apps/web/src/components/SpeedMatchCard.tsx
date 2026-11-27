'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import {
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  MessageCircle,
  Sparkles,
} from 'lucide-react';

import type { Student } from '../types';

export interface SpeedMatchCardProps {
  students?: Student[];
  currentIndex?: number;
  onIndexChange: (index: number) => void;
  matchScores?: Record<string, number>;
  requestedIds?: string[];
  onSendRequest?: (student: Student) => void;
  myProfile?: Student | null;
}

export default function SpeedMatchCard({
  students = [],
  currentIndex = 0,
  onIndexChange,
  matchScores = {},
  requestedIds = [],
  onSendRequest,
  myProfile,
}: SpeedMatchCardProps) {
  const student = students[currentIndex];

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLElement &&
        (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key === 'ArrowRight' && currentIndex < students.length - 1) {
        onIndexChange(currentIndex + 1);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        onIndexChange(currentIndex - 1);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, students.length, onIndexChange]);

  if (!student) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center dark:border-gray-800">
        <Sparkles size={36} className="mx-auto text-gray-400" />
        <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
          All caught up!
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          No more students matching your filters.
        </p>
      </div>
    );
  }

  const id = student._id || student.id;
  const score = matchScores[id] ?? 0;
  const isRequested = requestedIds.includes(id);

  const myTeach = (myProfile?.teachSkills ?? []).map((s) => s.toLowerCase());
  const myLearn = (myProfile?.learnSkills ?? []).map((s) => s.toLowerCase());
  const theirTeach = student.teachSkills.length
    ? student.teachSkills
    : (student.skillsToTeach ?? []);
  const theirLearn = student.learnSkills.length
    ? student.learnSkills
    : (student.skillsToLearn ?? []);

  const youCanTeachThem = myTeach.length
    ? theirLearn.filter((s) => myTeach.includes(s.toLowerCase()))
    : [];
  const theyCanTeachYou = myLearn.length
    ? theirTeach.filter((s) => myLearn.includes(s.toLowerCase()))
    : [];
  const avatarSrc = student.avatar ?? student.profileImage;

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center justify-between px-2 text-xs text-gray-500 dark:text-gray-400">
        <span>
          Student <strong>{currentIndex + 1}</strong> of{' '}
          <strong>{students.length}</strong>
        </span>
        <span className="hidden text-gray-400 sm:inline">
          Tip: Use ⬅️ ➡️ arrow keys to navigate
        </span>
      </div>

      <article className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-xl transition dark:border-gray-800 dark:bg-gray-900">
        <div className="relative h-28 bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-600 p-4">
          <div className="absolute right-4 top-4">
            {score > 0 && (
              <div className="flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-indigo-700 shadow dark:bg-gray-900 dark:text-indigo-300">
                <Sparkles size={13} className="text-amber-500" />
                {score}% Compatibility Match
              </div>
            )}
          </div>
        </div>

        <div className="px-6 pb-6 pt-0">
          <div className="-mt-12 flex items-end justify-between">
            <div className="flex size-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-indigo-100 text-2xl font-bold text-indigo-700 shadow-md dark:border-gray-900 dark:bg-indigo-950 dark:text-indigo-300">
              {avatarSrc ? (
                <Image
                  src={avatarSrc}
                  alt={student.name}
                  width={96}
                  height={96}
                  unoptimized
                  className="size-full object-cover"
                />
              ) : (
                (student.name || 'S').charAt(0).toUpperCase()
              )}
            </div>
          </div>

          <div className="mt-4">
            <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">
              {student.name}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400">
              <GraduationCap size={16} />
              {student.course || 'Student'}
            </p>
          </div>

          {student.bio && (
            <p className="mt-3.5 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
              &ldquo;{student.bio}&rdquo;
            </p>
          )}

          <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/30">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              <Sparkles size={14} />
              Mutual Exchange Breakdown
            </h3>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-white p-3 shadow-sm dark:bg-gray-800/80">
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  🎯 You can teach {student.name}:
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {youCanTeachThem.length ? (
                    youCanTeachThem.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-gray-400">
                      {theirLearn.slice(0, 2).join(', ') || 'Various skills'}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-white p-3 shadow-sm dark:bg-gray-800/80">
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  💡 {student.name} can teach you:
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {theyCanTeachYou.length ? (
                    theyCanTeachYou.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-gray-400">
                      {theirTeach.slice(0, 2).join(', ') || 'Various skills'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => onIndexChange(currentIndex - 1)}
              className="flex size-11 items-center justify-center rounded-2xl border border-gray-200 bg-white text-gray-700 transition hover:bg-gray-100 disabled:opacity-30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              title="Previous student"
            >
              <ChevronLeft size={22} />
            </button>

            <button
              type="button"
              disabled={isRequested}
              onClick={() => onSendRequest?.(student)}
              className="flex flex-1 transform items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700 active:scale-95 disabled:opacity-50"
            >
              <MessageCircle size={18} />
              {isRequested ? 'Request Sent' : '⚡ Propose Swap'}
            </button>

            <button
              type="button"
              disabled={currentIndex >= students.length - 1}
              onClick={() => onIndexChange(currentIndex + 1)}
              className="flex size-11 items-center justify-center rounded-2xl border border-gray-200 bg-white text-gray-700 transition hover:bg-gray-100 disabled:opacity-30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              title="Next student"
            >
              <ChevronRight size={22} />
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
