import { Tenant } from '../db/schema.js';
import { createLogger, Logger } from '../logger/index.js';

export interface TenantContext {
  tenant: Tenant;
  logger: Logger;
  traceId: string;
}

export function createTenantContext(tenant: Tenant, traceId: string): TenantContext {
  return {
    tenant,
    logger: createLogger(tenant.complianceMode),
    traceId,
  };
}
