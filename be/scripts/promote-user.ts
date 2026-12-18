/**
 * Grant a role to an existing account (bootstraps the first administrator).
 *   npm run user:promote -- someone@example.com SUPER_ADMIN
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const [email, role = 'ADMIN'] = process.argv.slice(2);
const ROLES = ['CUSTOMER', 'DESIGNER', 'ADMIN', 'SUPER_ADMIN'] as const;
if (!email || !ROLES.includes(role as (typeof ROLES)[number])) {
  console.error(`usage: npm run user:promote -- <email> [${ROLES.join('|')}]`);
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env['DIRECT_URL'] ?? process.env['DATABASE_URL']! }) });
const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
if (!user) {
  console.error(`No account with email ${email}. Register on the website first.`);
  process.exitCode = 1;
} else {
  await db.user.update({ where: { id: user.id }, data: { role: role as (typeof ROLES)[number] } });
  await db.auditLog.create({ data: { action: 'user.role_change', entity: 'User', entityId: user.id, changes: { from: user.role, to: role, via: 'cli' } } });
  console.log(`${email}: ${user.role} → ${role}`);
}
await db.$disconnect();
