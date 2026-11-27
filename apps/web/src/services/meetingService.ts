import type {
  Meeting,
  MeetingsListResponse,
  ScheduleMeetingInput,
  ScheduleMeetingResponse,
} from '../types';
import { apiRequest } from './api';

export async function scheduleMeeting(
  data: ScheduleMeetingInput
): Promise<ScheduleMeetingResponse> {
  return apiRequest<ScheduleMeetingResponse>('/meetings/schedule', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getMeetingsForRequest(
  requestId: string
): Promise<Meeting[]> {
  const result = await apiRequest<MeetingsListResponse>(
    `/meetings/request/${encodeURIComponent(requestId)}`
  );
  return result.meetings ?? [];
}

export async function cancelMeeting(
  id: string
): Promise<{ success: boolean; meeting?: Meeting }> {
  return apiRequest<{ success: boolean; meeting?: Meeting }>(
    `/meetings/${encodeURIComponent(id)}/cancel`,
    {
      method: 'PATCH',
    }
  );
}
