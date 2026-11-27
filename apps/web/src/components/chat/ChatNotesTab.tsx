'use client';

import { FileText } from 'lucide-react';

export interface ChatNotesTabProps {
  sharedNotes: string;
  notesSaving: boolean;
  onChange: (value: string) => void;
}

export default function ChatNotesTab({
  sharedNotes,
  notesSaving,
  onChange,
}: ChatNotesTabProps) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-white p-5 dark:bg-gray-900">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
            <FileText
              size={18}
              className="text-indigo-600 dark:text-indigo-400"
            />
            Collaborative Scratchpad
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Real-time notes, snippets, and study links saved for both of you.
          </p>
        </div>
        <span className="text-[11px] font-medium text-gray-400">
          {notesSaving ? 'Saving…' : '✓ Synced with partner'}
        </span>
      </div>

      <textarea
        value={sharedNotes}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Jot down notes, code snippets, or session links here... Both of you can view and edit."
        className="w-full flex-1 resize-none rounded-xl border border-gray-200 bg-gray-50 p-4 font-mono text-xs leading-relaxed text-gray-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
      />
    </div>
  );
}
