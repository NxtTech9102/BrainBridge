'use client';

import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import Image from 'next/image';
import {
  ArrowUp,
  Calendar,
  ExternalLink,
  FileText,
  LoaderCircle,
  MessageCircle,
  Sparkles,
  Video,
  X,
} from 'lucide-react';

import {
  useChatWorkspace,
  type ScheduleSessionInput,
} from '../hooks/useChatWorkspace';
import type { ChatMessage, ExchangeRequest, Student } from '../types';
import ChatMessageBubble from './chat/ChatMessageBubble';
import ChatNotesTab from './chat/ChatNotesTab';
import ChatRoadmapTab from './chat/ChatRoadmapTab';
import ChatVideoTab from './chat/ChatVideoTab';
import SessionSchedulerModal from './SessionSchedulerModal';

type ActiveTab = 'chat' | 'roadmap' | 'notes' | 'video';

interface GroupedMessages {
  day: string;
  messages: ChatMessage[];
}

export interface ChatModalProps {
  request: ExchangeRequest;
  currentStudent: Student | null;
  onClose?: () => void;
}

function formatTime(dateStr: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateDivider(dateStr: string): string {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ChatModal({
  request,
  currentStudent,
  onClose,
}: ChatModalProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [text, setText] = useState('');
  const [showScheduler, setShowScheduler] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [customMeetingLink, setCustomMeetingLink] = useState('');

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const requestId = request._id || request.id;

  const currentId = currentStudent?._id ?? '';
  const otherParticipant = useMemo(() => {
    const sender = typeof request.sender === 'object' ? request.sender : null;
    const recipient =
      typeof request.recipient === 'object' ? request.recipient : null;
    return sender && sender._id !== currentId ? sender : recipient;
  }, [request.sender, request.recipient, currentId]);

  const otherName = otherParticipant?.name ?? 'Student';

  const {
    messages,
    loading,
    error,
    sending,
    sharedNotes,
    notesSaving,
    roadmap,
    scheduling,
    emailNotificationBanner,
    dismissNotificationBanner,
    sendChatMessage,
    handleNotesChange,
    toggleRoadmapItem,
    scheduleSession,
  } = useChatWorkspace({
    requestId,
    currentStudent,
    otherParticipant,
  });

  useEffect(() => {
    if (activeTab === 'chat') {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function handleTextSubmit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    setText('');
    const ok = await sendChatMessage(trimmed, 'text', null);
    if (!ok) {
      setText(trimmed);
    }
  }

  async function shareRoadmapToChat() {
    const roadmapSummary = roadmap
      .map(
        (s) =>
          `📌 ${s.title} (${s.duration})\n` +
          s.goals.map((g) => `  • ${g}`).join('\n') +
          `\n  🎯 Deliverable: ${s.deliverable}`
      )
      .join('\n\n');

    await sendChatMessage(
      `✨ Shared AI Swap Roadmap for our sessions:\n\n${roadmapSummary}`,
      'roadmap_share',
      { roadmap }
    );
    setActiveTab('chat');
  }

  async function handleScheduleSession(sessionData: ScheduleSessionInput) {
    const done = await scheduleSession(sessionData);
    if (done) {
      setShowScheduler(false);
    }
  }

  async function handleLaunchGoogleMeet() {
    window.open('https://meet.google.com/new', '_blank', 'noopener,noreferrer');
    const topic = `${currentStudent?.teachSkills[0] ?? 'Skill'} ⟷ ${otherParticipant?.teachSkills?.[0] ?? 'Exchange'} Study Call`;
    await sendChatMessage(
      "📹 I've started an instant Google Meet room. Click below to join with video & screen share!",
      'call_invite',
      {
        link: 'https://meet.google.com/new',
        platform: 'Google Meet',
        topic,
      }
    );
    setActiveTab('chat');
  }

  async function handleShareCustomCall(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = customMeetingLink.trim();
    if (!raw) return;

    const formatted = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const platform = formatted.includes('zoom.us')
      ? 'Zoom'
      : formatted.includes('teams.microsoft')
        ? 'Microsoft Teams'
        : 'Google Meet';

    const topic = `${currentStudent?.teachSkills[0] ?? 'Skill'} ⟷ ${otherParticipant?.teachSkills?.[0] ?? 'Exchange'} Study Call`;

    await sendChatMessage(
      '📹 Here is our study call link. Click below to join with video & screen share!',
      'call_invite',
      {
        link: formatted,
        platform,
        topic,
      }
    );
    setCustomMeetingLink('');
    setActiveTab('chat');
  }

  function insertIcebreaker(type: 'hello' | 'teach_intro') {
    const teachSkills =
      currentStudent?.teachSkills.length
        ? currentStudent.teachSkills
        : (currentStudent?.skillsToTeach ?? []);
    const myFirstSkill = teachSkills[0] ?? 'skills';

    if (type === 'hello') {
      setText(
        `Hi ${otherName}! 👋 Excited to connect and swap skills. When are you free for our first session?`
      );
    } else {
      setText(
        `I can walk you through the fundamentals of ${myFirstSkill} to start. Let me know what specific topics you'd love to learn!`
      );
    }
  }

  function handleCopyCode(codeString: string, id: string) {
    void navigator.clipboard.writeText(codeString);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  }

  const grouped = useMemo(
    () =>
      messages.reduce<GroupedMessages[]>((acc, msg) => {
        const day = new Date(msg.createdAt).toDateString();
        const last = acc[acc.length - 1];
        if (last?.day === day) {
          last.messages.push(msg);
        } else {
          acc.push({ day, messages: [msg] });
        }
        return acc;
      }, []),
    [messages]
  );

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      style={{
        backgroundColor: 'rgba(0,0,0,0.65)',
        backdropFilter: 'blur(5px)',
      }}
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
      role="dialog"
      aria-modal="true"
      aria-label={`Study room with ${otherName}`}
    >
      <div
        className="relative flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900"
        style={{ height: 'min(700px, 92vh)' }}
      >
        <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 px-5 py-3.5 text-white shadow-md">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white shadow-inner">
              {otherParticipant?.profileImage ? (
                <Image
                  src={otherParticipant.profileImage}
                  alt={otherName}
                  width={40}
                  height={40}
                  unoptimized
                  className="size-10 rounded-full object-cover"
                />
              ) : (
                otherName.charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-bold leading-tight">{otherName}</h3>
              <p className="text-xs text-indigo-200">Exchange Study Room</p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-black/20 p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition ${
                activeTab === 'chat'
                  ? 'bg-white font-bold text-indigo-700 shadow'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              <MessageCircle size={14} />
              <span className="hidden sm:inline">Chat</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('roadmap')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition ${
                activeTab === 'roadmap'
                  ? 'bg-white font-bold text-indigo-700 shadow'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              <Sparkles size={14} />
              <span className="hidden sm:inline">AI Roadmap</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition ${
                activeTab === 'notes'
                  ? 'bg-white font-bold text-indigo-700 shadow'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              <FileText size={14} />
              <span className="hidden sm:inline">Notes</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition ${
                activeTab === 'video'
                  ? 'bg-emerald-600 font-bold text-white shadow'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              <Video size={14} className="text-emerald-300" />
              <span className="hidden sm:inline">Google Meet</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-8 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/20 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {activeTab === 'chat' && (
          <div className="flex flex-1 flex-col overflow-hidden bg-gray-50 dark:bg-gray-950">
            {emailNotificationBanner && (
              <div className="animate-in fade-in mx-4 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900 shadow-sm dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                <div className="flex items-center gap-2">
                  <Calendar
                    size={15}
                    className="shrink-0 text-blue-600 dark:text-blue-400"
                  />
                  <span className="font-medium">
                    {emailNotificationBanner.message}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {emailNotificationBanner.googleCalendarUrl && (
                    <a
                      href={emailNotificationBanner.googleCalendarUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-blue-700 underline hover:text-blue-900 dark:text-blue-300"
                    >
                      Google Calendar <ExternalLink size={11} />
                    </a>
                  )}
                  {emailNotificationBanner.meetingLink && (
                    <a
                      href={emailNotificationBanner.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-emerald-700 underline hover:text-emerald-900 dark:text-emerald-300"
                    >
                      Meeting Link <ExternalLink size={11} />
                    </a>
                  )}
                  {emailNotificationBanner.previewUrl && (
                    <a
                      href={emailNotificationBanner.previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-indigo-700 underline hover:text-indigo-900 dark:text-indigo-300"
                    >
                      Email Preview <ExternalLink size={11} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={dismissNotificationBanner}
                    className="ml-1 p-0.5 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            )}

            <div
              data-lenis-prevent
              className="flex-1 space-y-1 overflow-y-auto px-4 py-3"
            >
              {loading ? (
                <div className="flex h-full items-center justify-center gap-2 text-gray-400">
                  <LoaderCircle size={22} className="animate-spin" />
                  Loading conversation…
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-gray-400">
                  <div className="rounded-full bg-indigo-50 p-4 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <Sparkles size={28} />
                  </div>
                  <h4 className="font-semibold text-gray-800 dark:text-gray-200">
                    Start Your Skill Exchange
                  </h4>
                  <p className="max-w-xs text-xs text-gray-500">
                    Say hello, propose a study session spot, or launch a Google
                    Meet call!
                  </p>
                </div>
              ) : (
                grouped.map((group) => (
                  <div key={group.day}>
                    <div className="my-3 flex items-center gap-2">
                      <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
                      <span className="text-[11px] font-medium text-gray-400">
                        {formatDateDivider(
                          group.messages[0]?.createdAt ?? ''
                        )}
                      </span>
                      <div className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
                    </div>

                    {group.messages.map((msg) => {
                      const msgSenderId =
                        typeof msg.sender === 'object'
                          ? msg.sender._id
                          : msg.sender;
                      const isMe = msgSenderId === currentId;

                      return (
                        <div
                          key={msg._id}
                          className={`mb-2 flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`flex max-w-[85%] flex-col gap-1 sm:max-w-[75%] ${isMe ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className="rounded-2xl px-4 py-2.5 text-sm leading-relaxed"
                              style={
                                isMe
                                  ? {
                                      background:
                                        'linear-gradient(135deg,#4f46e5,#7c3aed)',
                                      color: '#fff',
                                      borderBottomRightRadius: '4px',
                                      opacity: msg._optimistic ? 0.7 : 1,
                                    }
                                  : {
                                      background:
                                        'var(--chat-bubble-other, #f3f4f6)',
                                      color:
                                        'var(--chat-bubble-other-text, #111827)',
                                      borderBottomLeftRadius: '4px',
                                    }
                              }
                            >
                              <ChatMessageBubble
                                message={msg}
                                otherName={otherName}
                                otherParticipant={otherParticipant}
                                currentStudent={currentStudent}
                                copiedCodeId={copiedCodeId}
                                onCopyCode={handleCopyCode}
                              />
                            </div>
                            <span className="px-1 text-[10px] text-gray-400">
                              {formatTime(msg.createdAt)}
                              {msg._optimistic && ' · Sending…'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
              {error && (
                <p className="py-1 text-center text-xs text-rose-500">
                  {error}
                </p>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto border-t border-gray-200 bg-white px-3 py-2 text-xs dark:border-gray-800 dark:bg-gray-900">
              <button
                type="button"
                onClick={() => void handleLaunchGoogleMeet()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                <Video size={13} />
                Start Google Meet
              </button>

              <button
                type="button"
                onClick={() => setShowScheduler(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                <Calendar size={13} />
                Propose Session
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('roadmap')}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-900/60 dark:bg-violet-950/60 dark:text-violet-300"
              >
                <Sparkles size={13} />
                AI Roadmap
              </button>

              <button
                type="button"
                onClick={() => insertIcebreaker('hello')}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-gray-600 transition hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-300"
              >
                👋 Say Hi
              </button>

              <button
                type="button"
                onClick={() => insertIcebreaker('teach_intro')}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-gray-600 transition hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-300"
              >
                🎯 Propose Topics
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleTextSubmit();
              }}
              className="flex items-end gap-2 border-t border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
            >
              <textarea
                id="chat-message-input"
                rows={1}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleTextSubmit();
                  }
                }}
                placeholder="Type a message… (Shift+Enter for newline)"
                className="flex-1 resize-none rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-indigo-900"
                style={{ minHeight: '40px', maxHeight: '120px' }}
                disabled={sending}
                aria-label="Chat message"
              />

              <button
                id="chat-send-btn"
                type="submit"
                disabled={!text.trim() || sending}
                aria-label="Send message"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white transition disabled:opacity-40"
                style={{
                  background: 'linear-gradient(135deg,#4f46e5,#7c3aed)',
                }}
              >
                {sending ? (
                  <LoaderCircle size={18} className="animate-spin" />
                ) : (
                  <ArrowUp size={18} />
                )}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'roadmap' && (
          <ChatRoadmapTab
            roadmap={roadmap}
            onToggleItem={toggleRoadmapItem}
            onShareToChat={shareRoadmapToChat}
          />
        )}

        {activeTab === 'notes' && (
          <ChatNotesTab
            sharedNotes={sharedNotes}
            notesSaving={notesSaving}
            onChange={handleNotesChange}
          />
        )}

        {activeTab === 'video' && (
          <ChatVideoTab
            otherName={otherName}
            customMeetingLink={customMeetingLink}
            onCustomMeetingLinkChange={setCustomMeetingLink}
            onLaunchGoogleMeet={handleLaunchGoogleMeet}
            onShareCustomCall={handleShareCustomCall}
          />
        )}
      </div>

      {showScheduler && (
        <SessionSchedulerModal
          partnerName={otherName}
          partnerEmail={otherParticipant?.email}
          defaultTopic={`Skill Swap: ${currentStudent?.teachSkills[0] ?? 'Learning'} ⟷ ${otherParticipant?.teachSkills?.[0] ?? 'Exchange'}`}
          onClose={() => setShowScheduler(false)}
          onSchedule={handleScheduleSession}
          isSubmitting={scheduling}
        />
      )}
    </div>
  );
}
