import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';
import { MemberRole } from '@skillswap/database';

export class CreateAdminInviteDto {
  @ApiProperty({
    description: 'Email address of the institution administrator to invite',
    example: 'principal@apex.edu',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Assigned role for the invited administrator',
    enum: MemberRole,
    default: MemberRole.INSTITUTION_ADMIN,
    required: false,
  })
  @IsEnum(MemberRole)
  @IsOptional()
  role?: MemberRole;
}
