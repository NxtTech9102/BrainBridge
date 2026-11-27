export interface Student {
  _id: string;
  id: string;
  name: string;
  email: string;
  course: string;
  bio: string;
  profileImage?: string;
  avatar?: string;
  teachSkills: string[];
  learnSkills: string[];
  skillsToTeach?: string[];
  skillsToLearn?: string[];
  isVerifiedCollegeStudent?: boolean;
  collegeStudentId?: string | null;
  enrolledDepartment?: string;
  enrolledCourse?: string;
  matchScore?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentProfileInput {
  name: string;
  course: string;
  bio: string;
  profileImage?: string;
  teachSkills: string[];
  learnSkills: string[];
}

export interface StudentListResponse {
  success?: boolean;
  count?: number;
  students?: Student[];
  data?: Student[];
}

export interface StudentDetailResponse {
  success?: boolean;
  student?: Student | null;
  data?: Student | null;
}
