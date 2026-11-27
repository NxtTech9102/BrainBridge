import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class AcceptAdminInviteDto {
  @ApiProperty({
    description: 'Full name of the institution administrator',
    example: 'Dr. Jane Doe',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Account password (minimum 8 characters)',
    example: 'SecurePassw0rd!',
    minLength: 8,
  })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @ApiProperty({
    description: 'Optional alias for name',
    required: false,
  })
  @IsString()
  @IsOptional()
  displayName?: string;
}
