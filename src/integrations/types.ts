import { TenantContext } from '../context/tenant-context.js';

export interface CallPayload {
  call_id: string;
  caller_name?: string;
  transcript?: string;
  phone?: string;
}

export interface IntegrationResult {
  success: boolean;
  data?: Record<string, unknown>;
  error?: string;
}

export interface IntegrationStrategy {
  execute(payload: CallPayload, ctx: TenantContext): Promise<IntegrationResult>;
}
