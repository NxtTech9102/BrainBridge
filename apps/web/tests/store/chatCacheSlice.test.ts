import { describe, expect, it } from 'vitest';

import { makeStore } from '../../src/store';
import { signOutLocal } from '../../src/store/authFlowSlice';
import {
  appendOptimisticMessage,
  reconcileOptimisticMessage,
  rollbackOptimisticMessage,
  setChatMessages,
  setSharedNotesCache,
  setWorkspaceCache,
} from '../../src/store/chatCacheSlice';
import type { ChatMessage } from '../../src/types';

const serverMessage: ChatMessage = {
  _id: 'm1',
  text: 'Hello!',
  type: 'text',
  metadata: null,
  sender: 'u1',
  createdAt: '2026-11-28T10:00:00.000Z',
};

describe('chatCacheSlice', () => {
  it('handles optimistic messages, reconciliation, rollback, workspace state, and signOutLocal cleanup', () => {
    const store = makeStore();

    store.dispatch(
      setChatMessages({ requestId: 'req1', messages: [serverMessage] })
    );

    const optimistic: ChatMessage = {
      _id: 'opt-1',
      text: 'Sending now',
      type: 'text',
      metadata: null,
      sender: 'u1',
      createdAt: '2026-11-28T10:01:00.000Z',
      _optimistic: true,
    };

    store.dispatch(
      appendOptimisticMessage({ requestId: 'req1', message: optimistic })
    );
    expect(store.getState().chatCache.byRequestId.req1?.messages).toHaveLength(
      2
    );

    // Polling update should retain in-flight optimistic messages
    store.dispatch(
      setChatMessages({ requestId: 'req1', messages: [serverMessage] })
    );
    expect(store.getState().chatCache.byRequestId.req1?.messages).toHaveLength(
      2
    );

    // Reconcile optimistic message with saved server copy
    store.dispatch(
      reconcileOptimisticMessage({
        requestId: 'req1',
        optimisticId: 'opt-1',
        savedMessage: { ...optimistic, _id: 'm2', _optimistic: false },
      })
    );
    expect(
      store.getState().chatCache.byRequestId.req1?.messages[1]?._id
    ).toBe('m2');

    // Rollback removes failed optimistic message
    store.dispatch(
      appendOptimisticMessage({
        requestId: 'req1',
        message: { ...optimistic, _id: 'opt-fail' },
      })
    );
    store.dispatch(
      rollbackOptimisticMessage({
        requestId: 'req1',
        optimisticId: 'opt-fail',
      })
    );
    expect(store.getState().chatCache.byRequestId.req1?.messages).toHaveLength(
      2
    );

    // Workspace & notes updates
    store.dispatch(
      setWorkspaceCache({
        requestId: 'req1',
        sharedNotes: 'Initial notes',
        roadmap: [],
      })
    );
    store.dispatch(
      setSharedNotesCache({ requestId: 'req1', sharedNotes: 'Updated notes' })
    );
    expect(store.getState().chatCache.byRequestId.req1?.sharedNotes).toBe(
      'Updated notes'
    );

    // Sign out wipes all cached chat rooms
    store.dispatch(signOutLocal());
    expect(store.getState().chatCache.byRequestId).toEqual({});
  });
});
