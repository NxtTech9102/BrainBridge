import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

const MAX_SKILLS = 20;
const MAX_SKILL_LENGTH = 50;

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  normalizeSkills(value: unknown): string[] {
    if (value === undefined || value === null) return [];
    const list = Array.isArray(value) ? value : String(value).split(',');
    const seen = new Set<string>();
    const skills: string[] = [];

    for (const raw of list) {
      const skill = String(raw).trim().slice(0, MAX_SKILL_LENGTH);
      const key = skill.toLowerCase();
      if (skill && !seen.has(key)) {
        seen.add(key);
        skills.push(skill);
      }
    }

    return skills.slice(0, MAX_SKILLS);
  }

  private mapUserToStudentDto(user: any) {
    const roster = user.rosterRecords?.[0];
    const isVerified = Boolean(user.studentId || roster);

    return {
      _id: user.id,
      id: user.id,
      name: user.displayName,
      email: user.emailNormalized,
      course: roster?.courseId || user.course || '',
      bio: user.bio || '',
      profileImage: user.profileImage || '',
      teachSkills: user.teachSkills || [],
      learnSkills: user.learnSkills || [],
      isVerifiedCollegeStudent: isVerified,
      collegeStudentId: user.studentId || roster?.externalRosterId || null,
      enrolledDepartment: roster?.departmentId || 'General',
      enrolledCourse: roster?.courseId || user.course || '',
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async getAllStudents() {
    const users = await this.prisma.user.findMany({
      where: {
        accountStatus: 'ACTIVE',
        course: { not: null },
      },
      include: {
        rosterRecords: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      count: users.length,
      students: users.map((u) => this.mapUserToStudentDto(u)),
    };
  }

  async getStudentById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        rosterRecords: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Student not found');
    }

    return {
      success: true,
      student: this.mapUserToStudentDto(user),
    };
  }

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        rosterRecords: true,
      },
    });

    if (!user || !user.course) {
      return { success: true, student: null };
    }

    return {
      success: true,
      student: this.mapUserToStudentDto(user),
    };
  }

  async saveMyProfile(
    userId: string,
    body: {
      name?: string;
      course?: string;
      bio?: string;
      profileImage?: string;
      teachSkills?: unknown;
      learnSkills?: unknown;
    }
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User account not found');
    }

    const updates: Record<string, any> = {};
    if (body.name !== undefined) updates.displayName = String(body.name).trim();
    if (body.course !== undefined) updates.course = String(body.course).trim();
    if (body.bio !== undefined) updates.bio = String(body.bio).trim();
    if (body.profileImage !== undefined) updates.profileImage = String(body.profileImage).trim();

    if (body.teachSkills !== undefined) {
      updates.teachSkills = this.normalizeSkills(body.teachSkills);
    }
    if (body.learnSkills !== undefined) {
      updates.learnSkills = this.normalizeSkills(body.learnSkills);
    }

    if (!user.course && !updates.course) {
      throw new BadRequestException('Course is required');
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: updates,
    });

    return {
      success: true,
      student: this.mapUserToStudentDto(updated),
    };
  }

  async updateStudent(id: string, userId: string, body: any) {
    if (id !== userId) {
      throw new ForbiddenException('You can only edit your own profile');
    }
    return this.saveMyProfile(userId, body);
  }

  async deleteStudent(id: string, userId: string) {
    if (id !== userId) {
      throw new ForbiddenException('You can only delete your own profile');
    }

    await this.prisma.user.delete({
      where: { id: userId },
    });

    return {
      success: true,
      message: 'Student deleted successfully',
    };
  }
}
