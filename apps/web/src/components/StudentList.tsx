'use client';

import { Users } from 'lucide-react';

import type { Student } from '../types';
import { getStaggerDelay } from '../utils/motionConfig';
import ScrollReveal from './motion/ScrollReveal';
import StudentCard from './StudentCard';

export interface StudentListProps {
  students?: Student[];
  matchScores?: Record<string, number>;
  requestedIds?: string[];
  onSendRequest?: (student: Student) => void;
}

export default function StudentList({
  students = [],
  matchScores = {},
  requestedIds = [],
  onSendRequest,
}: StudentListProps) {
  if (!students.length) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 px-6 py-14 text-center dark:border-gray-700">
        <Users size={36} className="mx-auto text-gray-400" />
        <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">
          No students found
        </h3>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          Try changing your search or filters.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {students.map((student, index) => {
        const id = student._id || student.id;

        return (
          <ScrollReveal
            key={id}
            delayMs={getStaggerDelay(index % 3)}
            className="flex"
          >
            <div className="w-full">
              <StudentCard
                student={student}
                matchScore={matchScores[id]}
                requestSent={requestedIds.some((rid) => rid === id)}
                onSendRequest={onSendRequest}
              />
            </div>
          </ScrollReveal>
        );
      })}
    </div>
  );
}
