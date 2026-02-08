import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/client.js';
import { tenants } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { createTenantContext, TenantContext } from '../context/tenant-context.js';
import { createLogger } from '../logger/index.js';
import { getStrategy } from '../integrations/registry.js';
import {
  initializeCall,
  markProcessing,
  markCompleted,
  markFailed,
} from '../state-machine/call-state.js';

const router = Router();

async function getTenant(tenantId: string) {
  const tenant = await db.query.tenants.findFirst({
    where: eq(tenants.id, tenantId),
  });

  if (!tenant) {
    throw new Error(`Tenant not found: ${tenantId}`);
  }

  return tenant;
}

router.post('/api/incoming-call', async (req: Request, res: Response) => {
  const traceId = uuidv4();
  res.setHeader('X-Trace-Id', traceId);

  const fallbackLogger = createLogger(false);
  let ctx: TenantContext | null = null;
  let tenantId: string | null = null;
  let callId: string | null = null;

  try {
    const { call_id, tenant_id, caller_name, transcript, phone } = req.body;
    callId = call_id;
    tenantId = tenant_id;

    if (!call_id || !tenant_id) {
      return res.status(400).json({
        error: 'Missing required fields: call_id and tenant_id',
        trace_id: traceId,
      });
    }

    const simulateCrash = req.query.simulate_crash === 'true';

    const tenant = await getTenant(tenant_id);
    ctx = createTenantContext(tenant, traceId);

    ctx.logger.info('Webhook received', {
      call_id,
      caller_name,
      transcript,
      phone,
    });

    const { isNew, existing } = await initializeCall(tenant_id, call_id, traceId);

    if (!isNew && existing) {
      switch (existing.status) {
        case 'COMPLETED':
          ctx.logger.info('Duplicate skipped - already completed', { call_id });
          return res.json(existing.responseJson);

        case 'FAILED':
          ctx.logger.info('Retrying failed call', { call_id });
          break;

        case 'PROCESSING':
          ctx.logger.info('Call in progress', { call_id });
          return res.status(202).json({
            status: 'in_progress',
            trace_id: traceId,
          });

        case 'RECEIVED':
          ctx.logger.info('Continuing from RECEIVED state', { call_id });
          break;
      }
    }

    await markProcessing(tenant_id, call_id);

    if (simulateCrash) {
      throw new Error(`Database failed for ${caller_name || 'John Doe'}`);
    }

    const strategy = getStrategy(tenant.integrationType as 'n8n' | 'keragon');
    const result = await strategy.execute(
      { call_id, caller_name, transcript, phone },
      ctx
    );

    if (!result.success) {
      throw new Error(result.error || 'Integration failed');
    }

    const responseJson = {
      success: true,
      ...result.data,
      trace_id: traceId,
    };

    await markCompleted(tenant_id, call_id, responseJson);

    ctx.logger.info('Call processed successfully', {
      call_id,
      status: 'COMPLETED',
    });

    return res.json(responseJson);

  } catch (error) {
    const logger = ctx?.logger ?? fallbackLogger;
    const errorObj = error instanceof Error ? error : new Error(String(error));

    logger.error('Processing failed', errorObj, {
      trace_id: traceId,
      error_code: 'PROCESSING_ERROR',
    });

    if (tenantId && callId) {
      try {
        await markFailed(tenantId, callId, 'PROCESSING_ERROR');
      } catch (dbError) {
        logger.error('Failed to mark call as failed', dbError as Error, {
          trace_id: traceId,
          error_code: 'DB_ERROR',
        });
      }
    }

    return res.status(500).json({
      error: 'Processing failed',
      trace_id: traceId,
    });
  }
});

export default router;
