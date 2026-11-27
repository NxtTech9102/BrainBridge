import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { MailModule } from '../mail/mail.module';
import { AuthModule } from '../auth/auth.module';
import {
  InstitutionApplicationsController,
  InstitutionsController,
} from './institutions.controller';
import { AdminSetupController } from './admin-setup.controller';
import { InstitutionsService } from './institutions.service';
import { DnsResolverService } from './dns-resolver.service';

@Module({
  imports: [DatabaseModule, MailModule, AuthModule],
  controllers: [
    InstitutionApplicationsController,
    InstitutionsController,
    AdminSetupController,
  ],
  providers: [InstitutionsService, DnsResolverService],
  exports: [InstitutionsService, DnsResolverService],
})
export class InstitutionsModule {}
