'use client';

import { type SyntheticEvent } from 'react';
import { ExternalLink, Video } from 'lucide-react';

export interface ChatVideoTabProps {
  otherName: string;
  customMeetingLink: string;
  onCustomMeetingLinkChange: (value: string) => void;
  onLaunchGoogleMeet: () => Promise<void> | void;
  onShareCustomCall: (e: SyntheticEvent<HTMLFormElement>) => Promise<void> | void;
}

export default function ChatVideoTab({
  otherName,
  customMeetingLink,
  onCustomMeetingLinkChange,
  onLaunchGoogleMeet,
  onShareCustomCall,
}: ChatVideoTabProps) {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-gray-50 p-5 dark:bg-gray-950">
      <div className="mx-auto w-full max-w-lg space-y-4">
        <div className="rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-indigo-700 p-6 text-white shadow-xl">
          <div className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-inner backdrop-blur-md">
              <Video size={26} />
            </div>
            <div>
              <h3 className="text-lg font-bold leading-tight">
                Google Meet Live Room
              </h3>
              <p className="text-xs text-emerald-100">
                High-definition audio, zero lag, and 60fps screen sharing.
              </p>
            </div>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={() => void onLaunchGoogleMeet()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-extrabold text-emerald-800 shadow-lg transition hover:bg-emerald-50 active:scale-95"
            >
              <ExternalLink size={16} />
              Launch Instant Google Meet &amp; Invite {otherName}
            </button>
            <p className="mt-2.5 text-center text-[11px] text-emerald-100">
              Opens Google Meet in a new tab &amp; posts a 1-click Join button
              to chat
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <h4 className="text-sm font-bold text-gray-900 dark:text-white">
            Already have a Meet or Zoom link?
          </h4>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Paste any Google Meet, Zoom, or Microsoft Teams link to share with{' '}
            {otherName}:
          </p>

          <form
            onSubmit={(e) => void onShareCustomCall(e)}
            className="mt-3.5 flex gap-2"
          >
            <input
              type="text"
              value={customMeetingLink}
              onChange={(e) => onCustomMeetingLinkChange(e.target.value)}
              placeholder="e.g. meet.google.com/abc-defg-hij or zoom.us/j/..."
              className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={!customMeetingLink.trim()}
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-40"
            >
              Share
            </button>
          </form>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
          <div className="rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <span className="text-lg">🖥️</span>
            <p className="mt-1 font-bold text-gray-800 dark:text-gray-200">
              Screen Share
            </p>
            <p className="text-[10px] text-gray-500">VS Code, Figma &amp; tabs</p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <span className="text-lg">🎙️</span>
            <p className="mt-1 font-bold text-gray-800 dark:text-gray-200">
              Noise Filtering
            </p>
            <p className="text-[10px] text-gray-500">Filters campus chatter</p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <span className="text-lg">🎓</span>
            <p className="mt-1 font-bold text-gray-800 dark:text-gray-200">
              Zero Friction
            </p>
            <p className="text-[10px] text-gray-500">Works on all devices</p>
          </div>
        </div>
      </div>
    </div>
  );
}
