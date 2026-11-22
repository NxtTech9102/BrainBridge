export interface AppConfig {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  WEB_BASE_URL: string;
  API_BASE_URL: string;
  DATABASE_URL: string;
  DATABASE_DIRECT_URL?: string;
  REDIS_URL?: string;
  SESSION_COOKIE_NAME: string;
  SESSION_SECRET: string;
  SESSION_TTL_SECONDS: number;
  BILLING_CURRENCY: string;
  DEFAULT_TIMEZONE: string;
}

export function validateConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const isProd = env.NODE_ENV === 'production';
  const errors: string[] = [];

  const nodeEnv = (env.NODE_ENV as AppConfig['NODE_ENV']) || 'development';
  const port = parseInt(env.PORT || '4000', 10);
  const webBaseUrl = env.WEB_BASE_URL || 'http://localhost:5173';
  const apiBaseUrl = env.API_BASE_URL || 'http://localhost:4000';
  const databaseUrl = env.DATABASE_URL || '';
  const databaseDirectUrl = env.DATABASE_DIRECT_URL || databaseUrl;
  const redisUrl = env.REDIS_URL;
  const sessionCookieName = env.SESSION_COOKIE_NAME || '__Host-ss_session';
  const sessionSecret = env.SESSION_SECRET || (isProd ? '' : 'dev-insecure-secret-key-32-chars-long!');
  const sessionTtl = parseInt(env.SESSION_TTL_SECONDS || '604800', 10);
  const billingCurrency = env.BILLING_CURRENCY || 'INR';
  const defaultTimezone = env.DEFAULT_TIMEZONE || 'Asia/Kolkata';

  if (!databaseUrl && isProd) {
    errors.push('DATABASE_URL is required in production');
  }

  if (!sessionSecret || (sessionSecret.length < 32 && isProd)) {
    errors.push('SESSION_SECRET must be at least 32 characters in production');
  }

  if (errors.length > 0) {
    throw new Error(`[Configuration Error] Failed to boot due to invalid environment:\n  - ${errors.join('\n  - ')}`);
  }

  return {
    NODE_ENV: nodeEnv,
    PORT: port,
    WEB_BASE_URL: webBaseUrl,
    API_BASE_URL: apiBaseUrl,
    DATABASE_URL: databaseUrl,
    DATABASE_DIRECT_URL: databaseDirectUrl,
    REDIS_URL: redisUrl,
    SESSION_COOKIE_NAME: sessionCookieName,
    SESSION_SECRET: sessionSecret,
    SESSION_TTL_SECONDS: sessionTtl,
    BILLING_CURRENCY: billingCurrency,
    DEFAULT_TIMEZONE: defaultTimezone,
  };
}
