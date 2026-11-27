import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateInstitutionApplicationDto {
  @ApiProperty({
    description: 'Legal or official display name of the educational institution',
    example: 'Apex Institute of Technology',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'URL-friendly unique identifier for the institution tenant',
    example: 'apex-tech',
  })
  @IsString()
  @IsNotEmpty()
  slug: string;

  @ApiProperty({
    description: 'Primary email domain or website URL of the institution',
    example: 'https://apex.edu/',
  })
  @IsString()
  @IsNotEmpty()
  domain: string;

  @ApiProperty({
    description: 'Contact or primary representative email for verification',
    example: 'admin@apex.edu',
  })
  @IsEmail()
  @IsNotEmpty()
  contactEmail: string;

  @ApiProperty({
    description: 'Timezone for scheduling and timestamp calculations',
    example: 'Asia/Kolkata',
    required: false,
    default: 'Asia/Kolkata',
  })
  @IsString()
  @IsOptional()
  timezone?: string;

  @ApiProperty({
    description: 'ISO-3166-1 alpha-2 country code',
    example: 'IN',
    required: false,
    default: 'IN',
  })
  @IsString()
  @IsOptional()
  countryCode?: string;
}
