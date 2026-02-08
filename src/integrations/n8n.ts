import { IntegrationStrategy, CallPayload, IntegrationResult } from './types.js';
import { TenantContext } from '../context/tenant-context.js';

export const n8nStrategy: IntegrationStrategy = {
  async execute(payload: CallPayload, ctx: TenantContext): Promise<IntegrationResult> {
    ctx.logger.info('Executing n8n integration', { call_id: payload.call_id });

    await new Promise(resolve => setTimeout(resolve, 100));

    return {
      success: true,
      data: {
        processed_by: 'n8n',
        workflow_id: 'wf_' + Math.random().toString(36).substring(7),
        timestamp: Date.now(),
      },
    };
  },
};
