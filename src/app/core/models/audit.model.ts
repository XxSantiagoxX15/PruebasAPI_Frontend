export interface AuditLog {
  id: number;
  username: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: string;
  authMethod?: string;
  ipAddress?: string;
  httpMethod: string;
  endpoint: string;
  statusCode: number;
  timestamp: string;
  createdAt: string;
}
