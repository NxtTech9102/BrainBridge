'use client';

import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, GraduationCap, MessageCircle, UserRound } from 'lucide-react';

import type { Student } from '../types';
import MatchScore from './MatchScore';

interface SkillTagsProps {
  skills?: string[];
  color?: 'indigo' | 'emerald';
}

function SkillTags({ skills = [], color = 'indigo' }: SkillTagsProps) {
  const colors: Record<'indigo' | 'emerald', string> = {
    indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
    emerald:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  };

  if (!skills.length) {
    return (
      <p className="mt-2 text-sm text-gray-400 dark:text-gray-500">
        Not specified
      </p>
    );
  }

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {skills.map((skill) => (
        <span
          key={skill}
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${colors[color]}`}
        >
          {skill}
        </span>
      ))}
    </div>
  );
}

export interface StudentCardProps {
  student: Student | null | undefined;
  matchScore?: number;
  onSendRequest?: (student: Student) => void;
  requestSent?: boolean;
}

export default function StudentCard({
  student,
  matchScore,
  onSendRequest,
  requestSent = false,
}: StudentCardProps) {
  if (!student) return null;

  const id = student._id || student.id;
  const name = student.name || 'Student';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const teachSkills = student.teachSkills.length
    ? student.teachSkills
    : (student.skillsToTeach ?? []);
  const learnSkills = student.learnSkills.length
    ? student.learnSkills
    : (student.skillsToLearn ?? []);
  const avatarSrc = student.avatar ?? student.profileImage;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {avatarSrc ? (
              <Image
                src={avatarSrc}
                alt={`${name}'s avatar`}
                width={48}
                height={48}
                unoptimized
                className="size-12 rounded-full object-cover"
              />
            ) : (
              initials || <UserRound size={22} />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="truncate font-semibold text-gray-900 dark:text-white">
                {name}
              </h3>
              {student.isVerifiedCollegeStudent && (
                <span className="inline-flex shrink-0 items-center rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950 dark:text-emerald-300">
                  ✓ ID: {student.collegeStudentId ?? 'Verified'}
                </span>
              )}
            </div>
            <p className="mt-1 flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
              <GraduationCap size={15} />
              <span className="truncate">
                {student.enrolledCourse ?? (student.course || 'Course not listed')}
              </span>
            </p>
          </div>
        </div>

        {matchScore !== undefined && matchScore > 0 && (
          <MatchScore score={matchScore} />
        )}
      </div>

      {student.bio && (
        <p className="mt-4 line-clamp-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
          {student.bio}
        </p>
      )}

      <div className="mt-5">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
          <BookOpen size={15} className="text-indigo-500" />
          Can teach
        </h4>
        <SkillTags skills={teachSkills} color="indigo" />
      </div>

      <div className="mt-4">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
          <BookOpen size={15} className="text-emerald-500" />
          Wants to learn
        </h4>
        <SkillTags skills={learnSkills} color="emerald" />
      </div>

      <div className="mt-auto grid grid-cols-2 gap-2 pt-6">
        <Link
          href={`/students/${id}`}
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <UserRound size={16} />
          Profile
        </Link>

        <button
          type="button"
          disabled={requestSent}
          onClick={() => onSendRequest?.(student)}
          className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-gray-400 dark:disabled:bg-gray-600"
        >
          <MessageCircle size={16} />
          {requestSent ? 'Requested' : 'Connect'}
        </button>
      </div>
    </article>
  );
}
