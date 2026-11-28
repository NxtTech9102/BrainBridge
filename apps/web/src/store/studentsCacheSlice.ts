import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';

import { getStudentById, getStudents } from '../services/studentService';
import type { Student } from '../types';
import { getErrorMessage } from '../utils/errors';

export const STUDENTS_CACHE_TTL_MS = 30_000;

export interface StudentsCacheState {
  items: Student[];
  byId: Record<string, Student>;
  updatedAt: number | null;
  loading: boolean;
  error: string;
}

interface StudentsSliceRoot {
  studentsCache: StudentsCacheState;
}

const initialState: StudentsCacheState = {
  items: [],
  byId: {},
  updatedAt: null,
  loading: false,
  error: '',
};

export function isStudentsCacheStale(
  updatedAt: number | null,
  now = Date.now()
): boolean {
  if (updatedAt === null) return true;
  return now - updatedAt > STUDENTS_CACHE_TTL_MS;
}

export const fetchStudents = createAsyncThunk<
  Student[],
  { force?: boolean } | undefined,
  { state: StudentsSliceRoot; rejectValue: string }
>(
  'studentsCache/fetchStudents',
  async (_arg, { rejectWithValue }) => {
    try {
      const data = await getStudents();
      return Array.isArray(data) ? data : [];
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, 'Failed to load students.'));
    }
  },
  {
    condition: (arg, { getState }) => {
      if (arg?.force) return true;
      const { loading, updatedAt, items } = getState().studentsCache;
      if (loading) return false;
      return items.length === 0 || isStudentsCacheStale(updatedAt);
    },
  }
);

export const fetchStudentById = createAsyncThunk<
  Student | null,
  { studentId: string; force?: boolean },
  { state: StudentsSliceRoot; rejectValue: string }
>(
  'studentsCache/fetchStudentById',
  async ({ studentId }, { rejectWithValue }) => {
    try {
      return await getStudentById(studentId);
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, 'Failed to load student.'));
    }
  },
  {
    condition: ({ studentId, force }, { getState }) => {
      if (!studentId) return false;
      if (force) return true;
      const { byId, updatedAt } = getState().studentsCache;
      return !byId[studentId] || isStudentsCacheStale(updatedAt);
    },
  }
);

function buildStudentIndex(items: Student[]): Record<string, Student> {
  const index: Record<string, Student> = {};
  for (const student of items) {
    const id = student._id || student.id;
    if (id) {
      index[id] = student;
    }
  }
  return index;
}

const studentsCacheSlice = createSlice({
  name: 'studentsCache',
  initialState,
  reducers: {
    setStudentsCache(state, action: PayloadAction<Student[]>) {
      state.items = action.payload;
      state.byId = buildStudentIndex(action.payload);
      state.updatedAt = Date.now();
      state.loading = false;
      state.error = '';
    },
    upsertStudentCache(state, action: PayloadAction<Student>) {
      const student = action.payload;
      const id = student._id || student.id;
      if (!id) return;

      state.byId[id] = student;
      const idx = state.items.findIndex((item) => (item._id || item.id) === id);
      if (idx >= 0) {
        state.items[idx] = student;
      } else {
        state.items.unshift(student);
      }
      state.updatedAt = Date.now();
    },
    clearStudentsCache(state) {
      state.items = [];
      state.byId = {};
      state.updatedAt = null;
      state.loading = false;
      state.error = '';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStudents.pending, (state) => {
        if (state.items.length === 0) {
          state.loading = true;
        }
        state.error = '';
      })
      .addCase(fetchStudents.fulfilled, (state, action) => {
        state.items = action.payload;
        state.byId = buildStudentIndex(action.payload);
        state.updatedAt = Date.now();
        state.loading = false;
        state.error = '';
      })
      .addCase(fetchStudents.rejected, (state, action) => {
        state.loading = false;
        if (state.items.length === 0) {
          state.error = action.payload ?? 'Failed to load students.';
        }
      })
      .addCase(fetchStudentById.fulfilled, (state, action) => {
        const student = action.payload;
        if (!student) return;
        const id = student._id || student.id;
        if (!id) return;
        state.byId[id] = student;
        const idx = state.items.findIndex(
          (item) => (item._id || item.id) === id
        );
        if (idx >= 0) {
          state.items[idx] = student;
        } else {
          state.items.push(student);
        }
      });
  },
});

export const { clearStudentsCache, setStudentsCache, upsertStudentCache } =
  studentsCacheSlice.actions;

export const studentsCacheReducer = studentsCacheSlice.reducer;
