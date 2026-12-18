// Copies the template document contracts (Zod schemas + lock rules) from the
// backend — the single source of truth — into the frontend.
//   node scripts/sync-domain.mjs        (runs automatically via `npm run sync:domain`)
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const src = resolve(import.meta.dirname, '../src/templates/domain');
const out = resolve(import.meta.dirname, '../../fe/lib/domain');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const files = readdirSync(src).filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'));
for (const file of files) {
  const code = readFileSync(join(src, file), 'utf8').replace(/from '(\.\.?\/[^']+)\.js'/g, "from '$1'");
  const header = `// GENERATED from be/src/templates/domain/${file} by be/scripts/sync-domain.mjs — do not edit.\n`;
  writeFileSync(join(out, file), header + code);
}
console.log(`synced ${files.length} domain files → ${out}`);
