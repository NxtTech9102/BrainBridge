import type { ChatMessage } from './chat';

export interface MeetingParticipant {
  _id: string;
  id: string;
  name: string;
  email: string;
  profileImage?: string | null;
}

export interface Meeting {
  _id: string;
  id: string;
  requestId: string;
  organizer: MeetingParticipant;
  attendee: MeetingParticipant;
  topic: string;
  spot: string;
  isVirtual: boolean;
  meetingLink?: string | null;
  googleCalendarUrl?: string | null;
  startTime: string;
  durationMinutes: number;
  status: string;
  emailSent: boolean;
  emailPreviewUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleMeetingInput {
  requestId: string;
  topic: string;
  spot: string;
  startTime: string;
  durationMinutes: number;
  isVirtual?: boolean;
  customMeetingLink?: string;
  sendEmail?: boolean;
}

export interface ScheduleMeetingResponse {
  success?: boolean;
  message?: string;
  meeting?: Meeting;
  postedMessage?: ChatMessage;
  previewUrl?: string;
  googleCalendarUrl?: string;
}

export interface MeetingsListResponse {
  success?: boolean;
  meetings?: Meeting[];
}
