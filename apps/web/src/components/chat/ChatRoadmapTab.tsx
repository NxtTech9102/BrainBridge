'use client';

import { Check, Share2, Sparkles } from 'lucide-react';

import type { RoadmapSession } from '../../types';

export interface ChatRoadmapTabProps {
  roadmap: RoadmapSession[];
  onToggleItem: (idx: number) => Promise<void> | void;
  onShareToChat: () => Promise<void> | void;
}

export default function ChatRoadmapTab({
  roadmap,
  onToggleItem,
  onShareToChat,
}: ChatRoadmapTabProps) {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-gray-50 p-5 dark:bg-gray-950">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
            <Sparkles
              size={18}
              className="text-indigo-600 dark:text-indigo-400"
            />
            Tailored Exchange Roadmap
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Custom 3-session syllabus generated for your mutual skills.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void onShareToChat()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Share2 size={13} />
            Share to Chat
          </button>
        </div>
      </div>

      <div className="space-y-3.5">
        {roadmap.map((session, idx) => (
          <div
            key={session.id || idx}
            className={`rounded-2xl border p-4 shadow-sm transition ${
              session.completed
                ? 'border-emerald-300 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                : 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void onToggleItem(idx)}
                  className={`flex size-6 shrink-0 items-center justify-center rounded-lg border transition ${
                    session.completed
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-gray-300 bg-white hover:border-indigo-500 dark:border-gray-700 dark:bg-gray-800'
                  }`}
                >
                  {session.completed && <Check size={14} />}
                </button>
                <h4
                  className={`text-sm font-bold ${
                    session.completed
                      ? 'text-gray-500 line-through'
                      : 'text-gray-900 dark:text-white'
                  }`}
                >
                  {session.title}
                </h4>
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {session.duration}
              </span>
            </div>

            <ul className="mt-3 space-y-1.5 pl-8 text-xs text-gray-600 dark:text-gray-300">
              {session.goals.map((goal, gIdx) => (
                <li key={gIdx} className="list-disc">
                  {goal}
                </li>
              ))}
            </ul>

            <div className="mt-3.5 rounded-xl bg-gray-50 p-2.5 text-xs dark:bg-gray-800/60">
              <span className="font-semibold text-gray-700 dark:text-gray-300">
                🎯 Deliverable:{' '}
              </span>
              <span className="text-gray-600 dark:text-gray-400">
                {session.deliverable}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
