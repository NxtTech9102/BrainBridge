'use client';

import { useCallback, useEffect, useState } from 'react';

import {
  createRequest,
  getRequests,
  updateRequestStatus,
} from '../services/requestService';
import type { CreateRequestInput, ExchangeRequest } from '../types';
import { getErrorMessage } from '../utils/errors';

export interface UseRequestsOptions {
  enabled?: boolean;
}

export interface UseRequestsResult {
  requests: ExchangeRequest[];
  loading: boolean;
  error: string;
  sendRequest: (requestData: CreateRequestInput) => Promise<ExchangeRequest>;
  acceptRequest: (requestId: string) => Promise<ExchangeRequest>;
  declineRequest: (requestId: string) => Promise<ExchangeRequest>;
  refreshRequests: () => Promise<void>;
}

export default function useRequests({
  enabled = true,
}: UseRequestsOptions = {}): UseRequestsResult {
  const [requests, setRequests] = useState<ExchangeRequest[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;

    async function load() {
      try {
        const data = await getRequests();
        if (!cancelled) {
          setRequests(Array.isArray(data) ? data : []);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Failed to load requests.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const refreshRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getRequests();
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load requests.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const sendRequest = useCallback(async (requestData: CreateRequestInput) => {
    const created = await createRequest(requestData);
    setRequests((prev) => [created, ...prev]);
    return created;
  }, []);

  const acceptRequest = useCallback(async (requestId: string) => {
    const updated = await updateRequestStatus(requestId, 'accepted');
    setRequests((prev) =>
      prev.map((r) =>
        (r._id || r.id) === requestId
          ? { ...r, ...updated, status: 'accepted' }
          : r
      )
    );
    return updated;
  }, []);

  const declineRequest = useCallback(async (requestId: string) => {
    const updated = await updateRequestStatus(requestId, 'declined');
    setRequests((prev) =>
      prev.map((r) =>
        (r._id || r.id) === requestId
          ? { ...r, ...updated, status: 'declined' }
          : r
      )
    );
    return updated;
  }, []);

  return {
    requests,
    loading,
    error,
    sendRequest,
    acceptRequest,
    declineRequest,
    refreshRequests,
  };
}
