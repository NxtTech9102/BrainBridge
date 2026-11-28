import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { ChatMessage, RoadmapSession } from '../types';
import { signOutLocal } from './authFlowSlice';

export interface ChatRoomCache {
  messages: ChatMessage[];
  messagesLoaded: boolean;
  sharedNotes: string;
  roadmap: RoadmapSession[];
  workspaceLoaded: boolean;
  updatedAt: number | null;
}

export interface ChatCacheState {
  byRequestId: Record<string, ChatRoomCache>;
}

const initialState: ChatCacheState = {
  byRequestId: {},
};

function ensureRoom(
  state: ChatCacheState,
  requestId: string
): ChatRoomCache {
  const existing = state.byRequestId[requestId];
  if (existing) return existing;

  const created: ChatRoomCache = {
    messages: [],
    messagesLoaded: false,
    sharedNotes: '',
    roadmap: [],
    workspaceLoaded: false,
    updatedAt: null,
  };
  state.byRequestId[requestId] = created;
  return created;
}

const chatCacheSlice = createSlice({
  name: 'chatCache',
  initialState,
  reducers: {
    setChatMessages(
      state,
      action: PayloadAction<{ requestId: string; messages: ChatMessage[] }>
    ) {
      const room = ensureRoom(state, action.payload.requestId);
      const optimistic = room.messages.filter((m) => m._optimistic);
      room.messages =
        optimistic.length > 0
          ? [...action.payload.messages, ...optimistic]
          : action.payload.messages;
      room.messagesLoaded = true;
      room.updatedAt = Date.now();
    },
    appendOptimisticMessage(
      state,
      action: PayloadAction<{ requestId: string; message: ChatMessage }>
    ) {
      const room = ensureRoom(state, action.payload.requestId);
      room.messages.push(action.payload.message);
    },
    reconcileOptimisticMessage(
      state,
      action: PayloadAction<{
        requestId: string;
        optimisticId: string;
        savedMessage: ChatMessage;
      }>
    ) {
      const room = ensureRoom(state, action.payload.requestId);
      room.messages = room.messages.map((m) =>
        m._id === action.payload.optimisticId ? action.payload.savedMessage : m
      );
      room.updatedAt = Date.now();
    },
    rollbackOptimisticMessage(
      state,
      action: PayloadAction<{ requestId: string; optimisticId: string }>
    ) {
      const room = state.byRequestId[action.payload.requestId];
      if (!room) return;
      room.messages = room.messages.filter(
        (m) => m._id !== action.payload.optimisticId
      );
    },
    appendChatMessage(
      state,
      action: PayloadAction<{ requestId: string; message: ChatMessage }>
    ) {
      const room = ensureRoom(state, action.payload.requestId);
      const exists = room.messages.some(
        (m) => m._id === action.payload.message._id
      );
      if (!exists) {
        room.messages.push(action.payload.message);
      }
      room.updatedAt = Date.now();
    },
    setWorkspaceCache(
      state,
      action: PayloadAction<{
        requestId: string;
        sharedNotes: string;
        roadmap: RoadmapSession[];
      }>
    ) {
      const room = ensureRoom(state, action.payload.requestId);
      room.sharedNotes = action.payload.sharedNotes;
      room.roadmap = action.payload.roadmap;
      room.workspaceLoaded = true;
      room.updatedAt = Date.now();
    },
    setSharedNotesCache(
      state,
      action: PayloadAction<{ requestId: string; sharedNotes: string }>
    ) {
      const room = ensureRoom(state, action.payload.requestId);
      room.sharedNotes = action.payload.sharedNotes;
    },
    setRoadmapCache(
      state,
      action: PayloadAction<{ requestId: string; roadmap: RoadmapSession[] }>
    ) {
      const room = ensureRoom(state, action.payload.requestId);
      room.roadmap = action.payload.roadmap;
    },
    clearChatCache(state) {
      state.byRequestId = {};
    },
  },
  extraReducers: (builder) => {
    builder.addCase(signOutLocal, (state) => {
      state.byRequestId = {};
    });
  },
});

export const {
  appendChatMessage,
  appendOptimisticMessage,
  clearChatCache,
  reconcileOptimisticMessage,
  rollbackOptimisticMessage,
  setChatMessages,
  setRoadmapCache,
  setSharedNotesCache,
  setWorkspaceCache,
} = chatCacheSlice.actions;

export const chatCacheReducer = chatCacheSlice.reducer;
