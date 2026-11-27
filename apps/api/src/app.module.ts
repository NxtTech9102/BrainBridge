import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DatabaseModule } from './modules/database/database.module';
import { MailModule } from './modules/mail/mail.module';
import { AuthModule } from './modules/auth/auth.module';
import { StudentsModule } from './modules/students/students.module';
import { RequestsModule } from './modules/requests/requests.module';
import { MeetingsModule } from './modules/meetings/meetings.module';
import { HealthModule } from './modules/health/health.module';
import { InstitutionsModule } from './modules/institutions/institutions.module';
import { TenantGuard } from './common/guards/tenant.guard';

@Module({
  imports: [
    DatabaseModule,
    MailModule,
    AuthModule,
    StudentsModule,
    RequestsModule,
    MeetingsModule,
    HealthModule,
    InstitutionsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: TenantGuard,
    },
  ],
})
export class AppModule {}
