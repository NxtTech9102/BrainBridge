import type {
  Student,
  StudentDetailResponse,
  StudentListResponse,
  StudentProfileInput,
} from '../types';
import { apiRequest } from './api';

type StudentApiPayload = Student[] | StudentListResponse;
type SingleStudentApiPayload = Student | StudentDetailResponse;

function unwrapStudentList(data: StudentApiPayload): Student[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.students)) return data.students;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

function unwrapStudentItem(data: SingleStudentApiPayload): Student | null {
  if ('_id' in data || 'id' in data) {
    return data as Student;
  }
  return data.student ?? data.data ?? null;
}

export async function getStudents(): Promise<Student[]> {
  const data = await apiRequest<StudentApiPayload>('/students');
  return unwrapStudentList(data);
}

export async function getStudentById(studentId: string): Promise<Student | null> {
  if (!studentId) {
    throw new Error('Student ID is required.');
  }

  const data = await apiRequest<SingleStudentApiPayload>(
    `/students/${encodeURIComponent(studentId)}`
  );

  return unwrapStudentItem(data);
}

export async function createStudent(
  studentData: StudentProfileInput
): Promise<Student | null> {
  const data = await apiRequest<SingleStudentApiPayload>('/students', {
    method: 'POST',
    body: JSON.stringify(studentData),
  });

  return unwrapStudentItem(data);
}

// Logged-in user's own profile. Resolves to null if they haven't created one.
export async function getMyProfile(): Promise<Student | null> {
  const data = await apiRequest<StudentDetailResponse>('/students/me');
  return data.student ?? null;
}

// Create or update the logged-in user's own profile.
export async function saveMyProfile(
  profileData: StudentProfileInput
): Promise<Student | null> {
  const data = await apiRequest<StudentDetailResponse>('/students/me', {
    method: 'PUT',
    body: JSON.stringify(profileData),
  });

  return data.student ?? null;
}

export async function updateStudent(
  studentId: string,
  studentData: Partial<StudentProfileInput>
): Promise<Student | null> {
  if (!studentId) {
    throw new Error('Student ID is required.');
  }

  const data = await apiRequest<SingleStudentApiPayload>(
    `/students/${encodeURIComponent(studentId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(studentData),
    }
  );

  return unwrapStudentItem(data);
}

export async function deleteStudent(
  studentId: string
): Promise<{ success: boolean }> {
  if (!studentId) {
    throw new Error('Student ID is required.');
  }

  return apiRequest<{ success: boolean }>(
    `/students/${encodeURIComponent(studentId)}`,
    {
      method: 'DELETE',
    }
  );
}
