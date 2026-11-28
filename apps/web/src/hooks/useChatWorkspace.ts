'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  getMessages,
  getWorkspace,
  sendMessage,
  updateWorkspace,
} from '../services/chatService';
import { scheduleMeeting } from '../services/meetingService';
import { useAppDispatch, useAppSelector } from '../store';
import {
  appendChatMessage,
  appendOptimisticMessage,
  reconcileOptimisticMessage,
  rollbackOptimisticMessage,
  setChatMessages,
  setRoadmapCache,
  setSharedNotesCache,
  setWorkspaceCache,
} from '../store/chatCacheSlice';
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

const EMPTY_MESSAGES: ChatMessage[] = [];
const EMPTY_ROADMAP: RoadmapSession[] = [];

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
  const dispatch = useAppDispatch();
  const room = useAppSelector((state) =>
    requestId ? state.chatCache.byRequestId[requestId] : undefined
  );

  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [notesSaving, setNotesSaving] = useState(false);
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
      dispatch(setChatMessages({ requestId, messages: msgs }));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load messages'));
    }
  }, [dispatch, requestId]);

  useEffect(() => {
    if (!requestId) return undefined;
    let cancelled = false;

    async function loadInitial() {
      await fetchMessages();

      try {
        const data = await getWorkspace(requestId);
        if (cancelled) return;
        const resolvedRoadmap =
          data.savedRoadmap && data.savedRoadmap.length > 0
            ? data.savedRoadmap
            : generateSwapRoadmap(currentStudent, otherParticipant);

        dispatch(
          setWorkspaceCache({
            requestId,
            sharedNotes: data.sharedNotes,
            roadmap: resolvedRoadmap,
          })
        );
      } catch {
        if (!cancelled) {
          dispatch(
            setWorkspaceCache({
              requestId,
              sharedNotes: '',
              roadmap: generateSwapRoadmap(currentStudent, otherParticipant),
            })
          );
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
  }, [dispatch, fetchMessages, requestId, currentStudent, otherParticipant]);

  const handleNotesChange = useCallback(
    (newVal: string) => {
      dispatch(setSharedNotesCache({ requestId, sharedNotes: newVal }));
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
    [dispatch, requestId]
  );

  const roadmap = room?.roadmap ?? EMPTY_ROADMAP;

  const toggleRoadmapItem = useCallback(
    async (idx: number) => {
      const updated = roadmap.map((item, i) =>
        i === idx ? { ...item, completed: !item.completed } : item
      );
      dispatch(setRoadmapCache({ requestId, roadmap: updated }));
      try {
        await updateWorkspace(requestId, { savedRoadmap: updated });
      } catch (err) {
        console.error('Failed to sync roadmap', err);
      }
    },
    [dispatch, requestId, roadmap]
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

      dispatch(appendOptimisticMessage({ requestId, message: optimistic }));

      try {
        const saved = await sendMessage(requestId, trimmed, type, metadata);
        dispatch(
          reconcileOptimisticMessage({
            requestId,
            optimisticId,
            savedMessage: saved,
          })
        );
        return true;
      } catch (err) {
        dispatch(rollbackOptimisticMessage({ requestId, optimisticId }));
        setError(getErrorMessage(err, 'Failed to send message'));
        return false;
      } finally {
        setSending(false);
      }
    },
    [currentId, currentStudent, dispatch, requestId, sending]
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
          dispatch(
            appendChatMessage({ requestId, message: res.postedMessage })
          );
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
    [dispatch, fetchMessages, otherName, otherParticipant, requestId, sendChatMessage]
  );

  const dismissNotificationBanner = useCallback(() => {
    setEmailNotificationBanner(null);
  }, []);

  return {
    messages: room?.messages ?? EMPTY_MESSAGES,
    loading: !(room?.messagesLoaded ?? false),
    error,
    sending,
    sharedNotes: room?.sharedNotes ?? '',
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
