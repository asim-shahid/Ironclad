import { db } from '../db/client.js';
import { callEvents, CallEvent, CallStatus } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';

export interface InitializeCallResult {
  isNew: boolean;
  existing?: CallEvent;
}

export async function initializeCall(
  tenantId: string,
  callId: string,
  traceId: string
): Promise<InitializeCallResult> {
  try {
    const result = await db.insert(callEvents).values({
      callId,
      tenantId,
      status: 'RECEIVED',
      traceId,
    }).onConflictDoNothing({
      target: [callEvents.tenantId, callEvents.callId],
    }).returning();

    if (result.length > 0) {
      return { isNew: true };
    }

    const existing = await db.query.callEvents.findFirst({
      where: and(
        eq(callEvents.tenantId, tenantId),
        eq(callEvents.callId, callId)
      ),
    });

    return { isNew: false, existing: existing ?? undefined };
  } catch (error) {
    const existing = await db.query.callEvents.findFirst({
      where: and(
        eq(callEvents.tenantId, tenantId),
        eq(callEvents.callId, callId)
      ),
    });

    if (existing) {
      return { isNew: false, existing };
    }

    throw error;
  }
}

export async function markProcessing(tenantId: string, callId: string): Promise<void> {
  await db.update(callEvents)
    .set({ status: 'PROCESSING' })
    .where(
      and(
        eq(callEvents.tenantId, tenantId),
        eq(callEvents.callId, callId)
      )
    );
}

export async function markCompleted(
  tenantId: string,
  callId: string,
  responseJson: object
): Promise<void> {
  await db.update(callEvents)
    .set({
      status: 'COMPLETED',
      responseJson,
    })
    .where(
      and(
        eq(callEvents.tenantId, tenantId),
        eq(callEvents.callId, callId)
      )
    );
}

export async function markFailed(
  tenantId: string,
  callId: string,
  errorCode: string
): Promise<void> {
  await db.update(callEvents)
    .set({
      status: 'FAILED',
      errorCode,
    })
    .where(
      and(
        eq(callEvents.tenantId, tenantId),
        eq(callEvents.callId, callId)
      )
    );
}

export async function getCallEvent(
  tenantId: string,
  callId: string
): Promise<CallEvent | undefined> {
  return db.query.callEvents.findFirst({
    where: and(
      eq(callEvents.tenantId, tenantId),
      eq(callEvents.callId, callId)
    ),
  });
}
