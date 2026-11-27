export const APP_NAME = 'SkillSwap Campus';

export const API_ENDPOINTS = {
  STUDENTS: '/students',
  REQUESTS: '/requests',
} as const;

export const REQUEST_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
} as const;

export const REQUEST_STATUS_OPTIONS = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: REQUEST_STATUS.PENDING },
  { label: 'Accepted', value: REQUEST_STATUS.ACCEPTED },
  { label: 'Declined', value: REQUEST_STATUS.DECLINED },
] as const;

export const SKILL_CATEGORIES: readonly string[] = [
  'Programming',
  'Web Development',
  'Mobile App Development',
  'Database Management',
  'UI/UX Design',
  'Graphic Design',
  'Video Editing',
  'Photography',
  'Communication',
  'Mathematics',
  'Languages',
  'Business',
];

export const DEFAULT_PAGE_SIZE = 9;

export const MAX_BIO_LENGTH = 500;

export const MAX_REQUEST_MESSAGE_LENGTH = 500;
