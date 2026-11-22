import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Req,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request } from 'express';
import { StudentsService } from './students.service';
import { AuthService } from '../auth/auth.service';

@ApiTags('Students')
@Controller('students')
export class StudentsController {
  constructor(
    private readonly studentsService: StudentsService,
    private readonly authService: AuthService
  ) {}

  private getUserIdFromReq(req: Request): string {
    const authHeader = req.headers.authorization;
    let token: string | undefined = undefined;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (req.cookies?.session_token) {
      token = req.cookies.session_token;
    }

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    const userId = this.authService.verifySessionToken(token);
    if (!userId) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    return userId;
  }

  @Get()
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Get all students' })
  async getStudents() {
    return this.studentsService.getAllStudents();
  }

  @Get('me')
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Get current student profile' })
  async getMyProfile(@Req() req: Request) {
    try {
      const userId = this.getUserIdFromReq(req);
      return this.studentsService.getMyProfile(userId);
    } catch {
      return { success: true, student: null };
    }
  }

  @Put('me')
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Save or update current student profile' })
  async saveMyProfile(@Req() req: Request, @Body() body: any) {
    const userId = this.getUserIdFromReq(req);
    return this.studentsService.saveMyProfile(userId, body);
  }

  @Post()
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Create student profile' })
  async createProfile(@Req() req: Request, @Body() body: any) {
    const userId = this.getUserIdFromReq(req);
    return this.studentsService.saveMyProfile(userId, body);
  }

  @Get(':id')
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Get student by ID' })
  async getStudentById(@Param('id') id: string) {
    return this.studentsService.getStudentById(id);
  }

  @Put(':id')
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Update student by ID' })
  async updateStudent(@Req() req: Request, @Param('id') id: string, @Body() body: any) {
    const userId = this.getUserIdFromReq(req);
    return this.studentsService.updateStudent(id, userId, body);
  }

  @Delete(':id')
  @SetMetadata('isPublic', true)
  @ApiOperation({ summary: 'Delete student profile' })
  async deleteStudent(@Req() req: Request, @Param('id') id: string) {
    const userId = this.getUserIdFromReq(req);
    return this.studentsService.deleteStudent(id, userId);
  }
}
