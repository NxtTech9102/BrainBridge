import type {
  ChatMessage,
  ChatMessageMetadata,
  ChatMessagesResponse,
  ChatMessageType,
  SendMessageResponse,
  UpdateWorkspaceInput,
  WorkspaceData,
  WorkspaceResponse,
} from '../types';
import { apiRequest } from './api';

export async function getMessages(requestId: string): Promise<ChatMessage[]> {
  const data = await apiRequest<ChatMessagesResponse>(
    `/chat/${encodeURIComponent(requestId)}/messages`
  );
  return Array.isArray(data.messages) ? data.messages : [];
}

export async function sendMessage(
  requestId: string,
  text: string,
  type: ChatMessageType = 'text',
  metadata: ChatMessageMetadata = null
): Promise<ChatMessage> {
  const data = await apiRequest<SendMessageResponse>(
    `/chat/${encodeURIComponent(requestId)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ text, type, metadata }),
    }
  );
  return data.message;
}

export async function getWorkspace(requestId: string): Promise<WorkspaceData> {
  const data = await apiRequest<WorkspaceResponse>(
    `/chat/${encodeURIComponent(requestId)}/workspace`
  );
  return {
    sharedNotes: data.sharedNotes ?? '',
    savedRoadmap: data.savedRoadmap ?? null,
  };
}

export async function updateWorkspace(
  requestId: string,
  payload: UpdateWorkspaceInput
): Promise<WorkspaceResponse> {
  return apiRequest<WorkspaceResponse>(
    `/chat/${encodeURIComponent(requestId)}/workspace`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
}
