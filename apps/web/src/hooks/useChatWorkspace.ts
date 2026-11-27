'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  getMessages,
  getWorkspace,
  sendMessage,
  updateWorkspace,
} from '../services/chatService';
import { scheduleMeeting } from '../services/meetingService';
import type {
  CallInviteMetadata,
  ChatMessage,
  ChatMessageMetadata,
  ChatMessageType,
  RequestParticipant,
  RoadmapSession,
  SessionProposalMetadata,
  Student,
} from '../types';
import { generateGoogleCalendarUrl } from '../utils/calendarExport';
import { getErrorMessage } from '../utils/errors';
import { generateSwapRoadmap } from '../utils/roadmapGenerator';

export interface EmailNotificationBannerState {
  message: string;
  previewUrl?: string;
  googleCalendarUrl?: string;
  meetingLink?: string;
}

export interface ScheduleSessionInput {
  spot: string;
  startTime: string;
  durationMinutes: number;
  topic: string;
  isVirtual: boolean;
  customMeetingLink: string;
  sendEmail: boolean;
}

interface UseChatWorkspaceOptions {
  requestId: string;
  currentStudent: Student | null;
  otherParticipant: RequestParticipant | null;
}

export interface UseChatWorkspaceResult {
  messages: ChatMessage[];
  loading: boolean;
  error: string;
  sending: boolean;
  sharedNotes: string;
  notesSaving: boolean;
  roadmap: RoadmapSession[];
  scheduling: boolean;
  emailNotificationBanner: EmailNotificationBannerState | null;
  dismissNotificationBanner: () => void;
  sendChatMessage: (
    msgText: string,
    type?: ChatMessageType,
    metadata?: ChatMessageMetadata
  ) => Promise<boolean>;
  handleNotesChange: (newVal: string) => void;
  toggleRoadmapItem: (idx: number) => Promise<void>;
  scheduleSession: (sessionData: ScheduleSessionInput) => Promise<boolean>;
}

export function useChatWorkspace({
  requestId,
  currentStudent,
  otherParticipant,
}: UseChatWorkspaceOptions): UseChatWorkspaceResult {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const [sharedNotes, setSharedNotes] = useState('');
  const [notesSaving, setNotesSaving] = useState(false);
  const [roadmap, setRoadmap] = useState<RoadmapSession[]>([]);
  const [scheduling, setScheduling] = useState(false);
  const [emailNotificationBanner, setEmailNotificationBanner] =
    useState<EmailNotificationBannerState | null>(null);

  const notesSaveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentId = currentStudent?._id ?? '';
  const otherName = otherParticipant?.name ?? 'Student';

  const fetchMessages = useCallback(async () => {
    if (!requestId) return;
    try {
      const msgs = await getMessages(requestId);
      setMessages(msgs);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load messages'));
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    if (!requestId) return undefined;
    let cancelled = false;

    async function loadInitial() {
      await fetchMessages();

      try {
        const data = await getWorkspace(requestId);
        if (cancelled) return;
        if (data.sharedNotes) setSharedNotes(data.sharedNotes);
        if (data.savedRoadmap && data.savedRoadmap.length > 0) {
          setRoadmap(data.savedRoadmap);
        } else {
          setRoadmap(generateSwapRoadmap(currentStudent, otherParticipant));
        }
      } catch {
        if (!cancelled) {
          setRoadmap(generateSwapRoadmap(currentStudent, otherParticipant));
        }
      }
    }

    void loadInitial();
    const intervalId = setInterval(() => {
      void fetchMessages();
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
      if (notesSaveTimeout.current) {
        clearTimeout(notesSaveTimeout.current);
      }
    };
  }, [fetchMessages, requestId, currentStudent, otherParticipant]);

  const handleNotesChange = useCallback(
    (newVal: string) => {
      setSharedNotes(newVal);
      setNotesSaving(true);
      if (notesSaveTimeout.current) {
        clearTimeout(notesSaveTimeout.current);
      }
      notesSaveTimeout.current = setTimeout(() => {
        void (async () => {
          try {
            await updateWorkspace(requestId, { sharedNotes: newVal });
          } catch (err) {
            console.error('Failed to sync notes', err);
          } finally {
            setNotesSaving(false);
          }
        })();
      }, 800);
    },
    [requestId]
  );

  const toggleRoadmapItem = useCallback(
    async (idx: number) => {
      const updated = roadmap.map((item, i) =>
        i === idx ? { ...item, completed: !item.completed } : item
      );
      setRoadmap(updated);
      try {
        await updateWorkspace(requestId, { savedRoadmap: updated });
      } catch (err) {
        console.error('Failed to sync roadmap', err);
      }
    },
    [requestId, roadmap]
  );

  const sendChatMessage = useCallback(
    async (
      msgText: string,
      type: ChatMessageType = 'text',
      metadata: ChatMessageMetadata = null
    ): Promise<boolean> => {
      const trimmed = msgText.trim();
      if (!trimmed || sending) return false;

      setSending(true);
      const optimisticId = `opt-${Date.now()}`;
      const senderStub = {
        _id: currentId,
        name: currentStudent?.name ?? 'You',
        profileImage: currentStudent?.profileImage ?? null,
      };

      let optimistic: ChatMessage;
      if (type === 'session_proposal') {
        optimistic = {
          _id: optimisticId,
          text: trimmed,
          type: 'session_proposal',
          metadata: metadata as SessionProposalMetadata | null,
          sender: senderStub,
          createdAt: new Date().toISOString(),
          _optimistic: true,
        };
      } else if (type === 'call_invite') {
        optimistic = {
          _id: optimisticId,
          text: trimmed,
          type: 'call_invite',
          metadata: metadata as CallInviteMetadata | null,
          sender: senderStub,
          createdAt: new Date().toISOString(),
          _optimistic: true,
        };
      } else if (type === 'roadmap_share') {
        optimistic = {
          _id: optimisticId,
          text: trimmed,
          type: 'roadmap_share',
          metadata: metadata as { roadmap: RoadmapSession[] } | null,
          sender: senderStub,
          createdAt: new Date().toISOString(),
          _optimistic: true,
        };
      } else {
        optimistic = {
          _id: optimisticId,
          text: trimmed,
          type: 'text',
          metadata: null,
          sender: senderStub,
          createdAt: new Date().toISOString(),
          _optimistic: true,
        };
      }

      setMessages((prev) => [...prev, optimistic]);

      try {
        const saved = await sendMessage(requestId, trimmed, type, metadata);
        setMessages((prev) =>
          prev.map((m) => (m._id === optimistic._id ? saved : m))
        );
        return true;
      } catch (err) {
        setMessages((prev) => prev.filter((m) => m._id !== optimistic._id));
        setError(getErrorMessage(err, 'Failed to send message'));
        return false;
      } finally {
        setSending(false);
      }
    },
    [currentId, currentStudent, requestId, sending]
  );

  const scheduleSession = useCallback(
    async (sessionData: ScheduleSessionInput): Promise<boolean> => {
      setScheduling(true);
      try {
        const res = await scheduleMeeting({
          requestId,
          topic: sessionData.topic,
          spot: sessionData.spot,
          startTime: sessionData.startTime,
          durationMinutes: sessionData.durationMinutes,
          isVirtual: sessionData.isVirtual,
          customMeetingLink: sessionData.customMeetingLink,
          sendEmail: sessionData.sendEmail,
        });

        if (res.postedMessage) {
          const posted = res.postedMessage;
          setMessages((prev) => [...prev, posted]);
        } else {
          await fetchMessages();
        }

        const resolvedMeetingLink =
          res.meeting?.meetingLink ?? sessionData.customMeetingLink;

        const gCalUrl =
          res.googleCalendarUrl ??
          generateGoogleCalendarUrl({
            title: `SkillSwap: ${sessionData.topic} w/ ${otherName}`,
            description: `Skill exchange session on SkillSwap Campus.\nTopic: ${sessionData.topic}\nWith: ${otherName}`,
            location: resolvedMeetingLink || sessionData.spot,
            meetingLink: resolvedMeetingLink || undefined,
            startTime: sessionData.startTime,
            durationMinutes: sessionData.durationMinutes,
            attendeeEmail: otherParticipant?.email,
          });

        setEmailNotificationBanner({
          message:
            res.message ??
            `Meeting scheduled automatically! Calendar invite sent to ${otherParticipant?.email ?? otherName}.`,
          previewUrl: res.previewUrl,
          googleCalendarUrl: gCalUrl,
          meetingLink: resolvedMeetingLink || undefined,
        });
        return true;
      } catch (err) {
        console.warn('API schedule failed, fallback to local chat message:', err);
        const summaryText = `📅 Study Session Proposed: ${sessionData.spot} on ${new Date(
          sessionData.startTime
        ).toLocaleString([], {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })} (${sessionData.durationMinutes} mins) — "${sessionData.topic}"`;

        const fallbackGCal = generateGoogleCalendarUrl({
          title: `SkillSwap: ${sessionData.topic} w/ ${otherName}`,
          description: `Skill exchange session on SkillSwap Campus.\nTopic: ${sessionData.topic}\nWith: ${otherName}`,
          location: sessionData.customMeetingLink || sessionData.spot,
          meetingLink: sessionData.customMeetingLink || undefined,
          startTime: sessionData.startTime,
          durationMinutes: sessionData.durationMinutes,
          attendeeEmail: otherParticipant?.email,
        });

        await sendChatMessage(summaryText, 'session_proposal', {
          ...sessionData,
          googleCalendarUrl: fallbackGCal,
        });
        return true;
      } finally {
        setScheduling(false);
      }
    },
    [fetchMessages, otherName, otherParticipant, requestId, sendChatMessage]
  );

  const dismissNotificationBanner = useCallback(() => {
    setEmailNotificationBanner(null);
  }, []);

  return {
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
  };
}
