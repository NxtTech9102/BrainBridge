import { configureStore } from '@reduxjs/toolkit';
import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from 'react-redux';

import { authFlowReducer } from './authFlowSlice';
import { chatCacheReducer } from './chatCacheSlice';
import { preferencesReducer } from './preferencesSlice';
import { requestsCacheReducer } from './requestsCacheSlice';
import { studentsCacheReducer } from './studentsCacheSlice';

export function makeStore() {
  return configureStore({
    reducer: {
      authFlow: authFlowReducer,
      studentsCache: studentsCacheReducer,
      requestsCache: requestsCacheReducer,
      chatCache: chatCacheReducer,
      preferences: preferencesReducer,
    },
  });
}

export const store = makeStore();

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = (): AppDispatch => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
