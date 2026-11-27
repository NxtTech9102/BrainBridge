export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';

export type UpdatableRequestStatus = 'accepted' | 'declined';

export interface RequestParticipant {
  _id: string;
  id?: string;
  name: string;
  email?: string;
  course?: string | null;
  teachSkills?: string[];
  learnSkills?: string[];
  profileImage?: string | null;
}

export interface ExchangeRequest {
  _id: string;
  id: string;
  sender: RequestParticipant | string;
  recipient: RequestParticipant | string;
  senderName?: string;
  recipientName?: string;
  message?: string;
  skillToTeach?: string;
  skillToLearn?: string;
  status: RequestStatus;
  sharedNotes?: string;
  savedRoadmap?: RoadmapSummaryItem[] | null;
  createdAt: string;
  updatedAt?: string;
}

export interface RoadmapSummaryItem {
  id: string;
  title: string;
  duration: string;
  completed: boolean;
  goals: string[];
  deliverable: string;
}

export interface CreateRequestInput {
  recipient?: string;
  recipientId?: string;
  message?: string;
}

export interface RequestListResponse {
  success?: boolean;
  count?: number;
  requests?: ExchangeRequest[];
  data?: ExchangeRequest[];
}

export interface RequestDetailResponse {
  success?: boolean;
  request?: ExchangeRequest;
  data?: ExchangeRequest;
}
