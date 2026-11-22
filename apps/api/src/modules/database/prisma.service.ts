import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@skillswap/database';
import { withTenantContext } from '@skillswap/database';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Connected to Neon PostgreSQL database.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Initial database connection attempt: ${msg}`);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Disconnected from database.');
  }

  /**
   * Run operations within a tenant-scoped transaction enforcing RLS on Neon DB.
   */
  async withTenant<T>(
    institutionId: string,
    operation: (tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0]) => Promise<T>
  ): Promise<T> {
    return withTenantContext(this, institutionId, operation);
  }
}
