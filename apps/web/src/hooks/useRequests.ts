'use client';

import { useCallback, useEffect } from 'react';

import { useAppDispatch, useAppSelector } from '../store';
import {
  fetchRequests,
  respondToExchangeRequest,
  sendExchangeRequest,
} from '../store/requestsCacheSlice';
import type { CreateRequestInput, ExchangeRequest } from '../types';

const EMPTY_REQUESTS: ExchangeRequest[] = [];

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
  const dispatch = useAppDispatch();

  const userId = useAppSelector(
    (state) => state.authFlow.user?.id ?? state.authFlow.profile?._id ?? ''
  );
  const snapshot = useAppSelector((state) =>
    userId ? state.requestsCache.byUserId[userId] : undefined
  );
  const storeLoading = useAppSelector((state) => state.requestsCache.loading);
  const error = useAppSelector((state) => state.requestsCache.error);

  useEffect(() => {
    if (!enabled || !userId) return;
    void dispatch(fetchRequests({ userId }));
  }, [dispatch, enabled, userId]);

  const refreshRequests = useCallback(async () => {
    if (!userId) return;
    await dispatch(fetchRequests({ userId, force: true }));
  }, [dispatch, userId]);

  const sendRequest = useCallback(
    async (requestData: CreateRequestInput): Promise<ExchangeRequest> => {
      const result = await dispatch(
        sendExchangeRequest({ userId, input: requestData })
      ).unwrap();
      return result.request;
    },
    [dispatch, userId]
  );

  const acceptRequest = useCallback(
    async (requestId: string): Promise<ExchangeRequest> => {
      const result = await dispatch(
        respondToExchangeRequest({ userId, requestId, status: 'accepted' })
      ).unwrap();
      return result.request;
    },
    [dispatch, userId]
  );

  const declineRequest = useCallback(
    async (requestId: string): Promise<ExchangeRequest> => {
      const result = await dispatch(
        respondToExchangeRequest({ userId, requestId, status: 'declined' })
      ).unwrap();
      return result.request;
    },
    [dispatch, userId]
  );

  const requests = snapshot?.requests ?? EMPTY_REQUESTS;
  const loading = enabled && !snapshot && storeLoading;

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
