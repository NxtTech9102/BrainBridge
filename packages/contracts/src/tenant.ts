export interface TenantContext {
  institutionId: string;
  userId: string;
  membershipId: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN' | 'SUPPORT';
}

export interface HealthResponse {
  status: 'ok' | 'error';
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
  services?: {
    database?: 'connected' | 'disconnected';
    cache?: 'connected' | 'disconnected';
  };
}
