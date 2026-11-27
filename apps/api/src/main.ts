import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { validateConfig } from '@skillswap/config';
import { AppModule } from './app.module';
import { ProblemDetailsFilter } from './common/filters/problem-details.filter';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  // Fail-fast startup configuration check
  const config = validateConfig(process.env);
  logger.log(`Configuration verified. Environment: ${config.NODE_ENV}`);

  const app = await NestFactory.create(AppModule);

  // Global prefix for all endpoints (/api)
  app.setGlobalPrefix('api');

  // Security cookies
  app.use(cookieParser());

  // CORS
  app.enableCors({
    origin: [
      config.WEB_BASE_URL,
      'http://localhost:5173',
      'http://localhost:3000',
      'http://127.0.0.1:5173',
    ],
    credentials: true,
  });

  // Global RFC 7807 error filter
  app.useGlobalFilters(new ProblemDetailsFilter());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    })
  );

  // OpenAPI documentation
  if (config.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('SkillSwap Campus API')
      .setDescription('SkillSwap Campus REST API specification (NestJS & Neon PostgreSQL)')
      .setVersion('1.0')
      .addTag('Auth', 'Authentication & OTP verification')
      .addTag('Institutions', 'Institution onboarding & domain verification')
      .addTag('Admin Onboarding & Setup', 'Admin invitations & tenant activation')
      .addTag('Students', 'Student profiles & skills')
      .addTag('Requests', 'Peer skill exchange requests')
      .addTag('Meetings', 'Session scheduling & calendar invites')
      .addTag('Health', 'Liveness and readiness probes')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
    logger.log('OpenAPI Swagger UI mounted at /api/docs');
  }

  await app.listen(config.PORT);
  logger.log(`SkillSwap Campus API listening on port ${config.PORT} (Base path: /api)`);
}

bootstrap().catch((err) => {
  console.error('[Fatal Bootstrap Error]', err);
  process.exit(1);
});
