import type {
  CreateRequestInput,
  ExchangeRequest,
  RequestDetailResponse,
  RequestListResponse,
  UpdatableRequestStatus,
} from '../types';
import { apiRequest } from './api';

type RequestApiListPayload = ExchangeRequest[] | RequestListResponse;
type SingleRequestApiPayload = ExchangeRequest | RequestDetailResponse;

function unwrapRequestList(data: RequestApiListPayload): ExchangeRequest[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.requests)) return data.requests;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

function unwrapRequestItem(data: SingleRequestApiPayload): ExchangeRequest {
  if ('_id' in data || 'id' in data) {
    return data as ExchangeRequest;
  }
  if (data.request) return data.request;
  if (data.data) return data.data;
  throw new Error('Unexpected response shape from requests API.');
}

export async function getRequests(): Promise<ExchangeRequest[]> {
  return unwrapRequestList(
    await apiRequest<RequestApiListPayload>('/requests')
  );
}

export async function getRequestById(
  requestId: string
): Promise<ExchangeRequest> {
  if (!requestId) {
    throw new Error('Request ID is required.');
  }

  const data = await apiRequest<SingleRequestApiPayload>(
    `/requests/${encodeURIComponent(requestId)}`
  );

  return unwrapRequestItem(data);
}

export async function createRequest(
  requestData: CreateRequestInput
): Promise<ExchangeRequest> {
  if (!requestData.recipient && !requestData.recipientId) {
    throw new Error('A recipient is required to send a request.');
  }

  const data = await apiRequest<SingleRequestApiPayload>('/requests', {
    method: 'POST',
    body: JSON.stringify(requestData),
  });

  return unwrapRequestItem(data);
}

export async function updateRequestStatus(
  requestId: string,
  status: UpdatableRequestStatus
): Promise<ExchangeRequest> {
  if (!requestId) {
    throw new Error('Request ID is required.');
  }

  const data = await apiRequest<SingleRequestApiPayload>(
    `/requests/${encodeURIComponent(requestId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );

  return unwrapRequestItem(data);
}
