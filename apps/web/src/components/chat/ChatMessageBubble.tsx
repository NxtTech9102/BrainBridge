'use client';

import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  Video,
} from 'lucide-react';

import type { ChatMessage, RequestParticipant, Student } from '../../types';
import {
  downloadCalendarEvent,
  generateGoogleCalendarUrl,
} from '../../utils/calendarExport';

export interface ChatMessageBubbleProps {
  message: ChatMessage;
  otherName: string;
  otherParticipant: RequestParticipant | null;
  currentStudent: Student | null;
  copiedCodeId: string | null;
  onCopyCode: (code: string, id: string) => void;
}

export default function ChatMessageBubble({
  message,
  otherName,
  otherParticipant,
  currentStudent,
  copiedCodeId,
  onCopyCode,
}: ChatMessageBubbleProps) {
  if (message.type === 'session_proposal' && message.metadata) {
    const {
      spot,
      startTime,
      durationMinutes,
      topic,
      emailSent,
      previewUrl,
      meetingLink,
      googleCalendarUrl,
    } = message.metadata;
    const dateObj = new Date(startTime);

    return (
      <div className="w-full rounded-2xl border border-indigo-200 bg-white p-4 text-gray-900 shadow-sm dark:border-indigo-900/60 dark:bg-gray-900 dark:text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Calendar size={15} />
            Study Session Scheduled
          </div>
          {emailSent && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <Mail size={11} />
              Email Invite Sent
            </span>
          )}
        </div>

        <h4 className="mt-2 text-sm font-semibold">
          {topic || 'Skill Swap Session'}
        </h4>

        <div className="mt-2.5 space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
          <p className="flex items-center gap-1.5 font-medium">
            <MapPin size={14} className="shrink-0 text-rose-500" />
            <span>{spot}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Calendar size={14} className="shrink-0 text-indigo-500" />
            <span>
              {dateObj.toLocaleDateString([], {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}{' '}
              at{' '}
              {dateObj.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}{' '}
              ({durationMinutes} mins)
            </span>
          </p>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-2 dark:border-gray-800">
          <a
            href={
              googleCalendarUrl ??
              generateGoogleCalendarUrl({
                title: `SkillSwap: ${topic} w/ ${otherName}`,
                description: `Skill exchange session on SkillSwap Campus.\nTopic: ${topic}\nLocation: ${spot}`,
                location: meetingLink ?? spot,
                meetingLink,
                startTime: dateObj,
                durationMinutes: durationMinutes || 45,
                attendeeEmail: otherParticipant?.email,
              })
            }
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Calendar size={13} />
            Add to Google Calendar
          </a>

          {meetingLink ? (
            <a
              href={meetingLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Video size={13} />
              {meetingLink.includes('meet.google.com')
                ? 'Join Google Meet'
                : 'Join Video Call'}
            </a>
          ) : null}

          <button
            type="button"
            onClick={() =>
              downloadCalendarEvent({
                title: `SkillSwap: ${topic} w/ ${otherName}`,
                location: meetingLink ?? spot,
                startTime: dateObj,
                durationMinutes: durationMinutes || 45,
                description: `Skill exchange session between ${currentStudent?.name ?? 'You'} and ${otherName}.\nMeeting Link: ${meetingLink ?? spot}`,
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1.5 text-[11px] font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            title="Download standard .ics file for Apple Calendar or Outlook"
          >
            .ics file
          </button>

          {previewUrl && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              View Email <ExternalLink size={11} />
            </a>
          )}
        </div>
      </div>
    );
  }

  if (message.type === 'call_invite' && message.metadata) {
    const { link, platform, topic } = message.metadata;

    return (
      <div className="w-full rounded-2xl border border-emerald-200 bg-white p-4 text-gray-900 shadow-sm dark:border-emerald-900/60 dark:bg-gray-900 dark:text-white">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
            Live Study Call · {platform || 'Google Meet'}
          </span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            HD Screen Share Ready
          </span>
        </div>

        <h4 className="mt-2 text-sm font-semibold">
          {topic || 'Skill Exchange Live Call'}
        </h4>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Full screen sharing, audio, and presentation mode powered by{' '}
          {platform || 'Google Meet'}.
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-2 dark:border-gray-800">
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-md transition hover:bg-emerald-700"
          >
            <Video size={14} />
            Join {platform || 'Google Meet'}
            <ExternalLink size={12} />
          </a>

          <button
            type="button"
            onClick={() => onCopyCode(link, `call-${message._id}`)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
          >
            {copiedCodeId === `call-${message._id}` ? (
              <Check size={13} className="text-emerald-500" />
            ) : (
              <Copy size={13} />
            )}
            {copiedCodeId === `call-${message._id}`
              ? 'Link Copied'
              : 'Copy Link'}
          </button>
        </div>
      </div>
    );
  }

  if (message.text.includes('```')) {
    const parts = message.text.split('```');
    return (
      <div className="space-y-2">
        {parts.map((part, index) => {
          if (index % 2 === 1) {
            const codeKey = `code-${message._id}-${index}`;
            return (
              <div
                key={index}
                className="relative rounded-lg bg-gray-950 p-3 font-mono text-xs text-emerald-400"
              >
                <button
                  type="button"
                  onClick={() => onCopyCode(part.trim(), codeKey)}
                  className="absolute right-2 top-2 rounded bg-gray-800 p-1 text-gray-300 hover:text-white"
                  title="Copy code"
                >
                  {copiedCodeId === codeKey ? (
                    <Check size={12} className="text-emerald-400" />
                  ) : (
                    <Copy size={12} />
                  )}
                </button>
                <pre className="overflow-x-auto whitespace-pre-wrap">
                  {part.trim()}
                </pre>
              </div>
            );
          }
          return part ? <p key={index}>{part}</p> : null;
        })}
      </div>
    );
  }

  return <p className="whitespace-pre-wrap">{message.text}</p>;
}
