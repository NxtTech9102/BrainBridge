import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class DomainVerificationDto {
  @ApiProperty({
    description: 'Optional specific domain string to verify (if omitted, defaults to primary pending domain)',
    example: 'apex.edu',
    required: false,
  })
  @IsString()
  @IsOptional()
  domain?: string;
}
