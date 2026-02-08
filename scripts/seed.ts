import { db, closeDb } from '../src/db/client.js';
import { tenants } from '../src/db/schema.js';
import 'dotenv/config';

async function seed() {
  const existingTenants = await db.select().from(tenants);

  if (existingTenants.length > 0) {
    await closeDb();
    return;
  }

  await db.insert(tenants).values([
    {
      name: 'General Clinic',
      complianceMode: false,
      integrationType: 'n8n',
    },
    {
      name: 'Dental Practice',
      complianceMode: true,
      integrationType: 'keragon',
    },
  ]);

  await closeDb();
}

seed().catch(() => {
  process.exit(1);
});
