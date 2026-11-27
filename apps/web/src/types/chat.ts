import type { RequestParticipant, RoadmapSummaryItem } from './request';

export type RoadmapSession = RoadmapSummaryItem;

export type ChatMessageType =
  | 'text'
  | 'session_proposal'
  | 'call_invite'
  | 'roadmap_share';

export interface SessionProposalMetadata {
  spot: string;
  startTime: string;
  durationMinutes: number;
  topic: string;
  isVirtual?: boolean;
  customMeetingLink?: string;
  sendEmail?: boolean;
  emailSent?: boolean;
  previewUrl?: string;
  meetingLink?: string;
  googleCalendarUrl?: string;
}

export interface CallInviteMetadata {
  link: string;
  platform: string;
  topic: string;
}

export interface RoadmapShareMetadata {
  roadmap: RoadmapSession[];
}

export type ChatMessageMetadata =
  | SessionProposalMetadata
  | CallInviteMetadata
  | RoadmapShareMetadata
  | null;

interface ChatMessageCommon {
  _id: string;
  id?: string;
  text: string;
  sender: RequestParticipant | string;
  createdAt: string;
  _optimistic?: boolean;
}

export type ChatMessage =
  | (ChatMessageCommon & {
      type?: 'text';
      metadata?: null;
    })
  | (ChatMessageCommon & {
      type: 'session_proposal';
      metadata: SessionProposalMetadata | null;
    })
  | (ChatMessageCommon & {
      type: 'call_invite';
      metadata: CallInviteMetadata | null;
    })
  | (ChatMessageCommon & {
      type: 'roadmap_share';
      metadata: RoadmapShareMetadata | null;
    });

export interface WorkspaceData {
  sharedNotes: string;
  savedRoadmap: RoadmapSession[] | null;
}

export interface UpdateWorkspaceInput {
  sharedNotes?: string;
  savedRoadmap?: RoadmapSession[];
}

export interface ChatMessagesResponse {
  messages?: ChatMessage[];
}

export interface SendMessageResponse {
  message: ChatMessage;
}

export interface WorkspaceResponse {
  sharedNotes?: string;
  savedRoadmap?: RoadmapSession[] | null;
}
