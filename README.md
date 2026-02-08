# Ironclad Webhook

A webhook that handles voice call data with optional PII redaction for HIPAA compliance.

## Setup

```bash
npm install
```

Create a PostgreSQL database called `ironclad`, then update `.env`:

```
DATABASE_URL=postgres://postgres:postgres@localhost:5432/ironclad
PORT=3000
```

Push the schema and seed test data:

```bash
npm run db:push
npm run seed
```

Get tenant IDs:

```bash
psql ironclad -c "SELECT id, name, compliance_mode FROM tenants;"
```

Start the server:

```bash
npm run dev
```

Open `http://localhost:3000` and paste the tenant IDs to run tests.

## How it works

Each tenant has a `compliance_mode` flag:

- `false` - logs show real data (names, phones)
- `true` - logs show `[REDACTED]` instead

The webhook receives call data, processes it through an integration (n8n or keragon), and stores the result. If the same `call_id` comes again, it returns the cached response instead of processing twice.

## API

```
POST /api/incoming-call

{
  "call_id": "call_123",
  "tenant_id": "uuid",
  "caller_name": "John Smith",
  "phone": "555-123-4567",
  "transcript": "Call transcript..."
}
```

Returns processed result with a `trace_id` for debugging.

Add `?simulate_crash=true` to test error handling.

## Database

Two tables:

- `tenants` - id, name, compliance_mode, integration_type
- `call_events` - call_id, tenant_id, status, response_json, trace_id, error_code

Status flow: RECEIVED -> PROCESSING -> COMPLETED (or FAILED)

## Commands

```bash
npm run dev       # start server
npm run db:push   # push schema
npm run seed      # create test tenants
```
