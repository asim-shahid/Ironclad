import { pgTable, text, uuid, boolean, timestamp, jsonb, uniqueIndex } from 'drizzle-orm/pg-core';

export const tenants = pgTable('tenants', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  complianceMode: boolean('compliance_mode').notNull().default(false),
  integrationType: text('integration_type', {
    enum: ['n8n', 'keragon']
  }).notNull(),
});

export const callEvents = pgTable('call_events', {
  callId: text('call_id').notNull(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id),
  status: text('status', {
    enum: ['RECEIVED', 'PROCESSING', 'COMPLETED', 'FAILED']
  }).notNull(),
  responseJson: jsonb('response_json'),
  traceId: uuid('trace_id').notNull(),
  errorCode: text('error_code'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  uniqueCallPerTenant: uniqueIndex('unique_call_per_tenant')
    .on(table.tenantId, table.callId),
}));

export type Tenant = typeof tenants.$inferSelect;
export type NewTenant = typeof tenants.$inferInsert;
export type CallEvent = typeof callEvents.$inferSelect;
export type NewCallEvent = typeof callEvents.$inferInsert;
export type CallStatus = 'RECEIVED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
