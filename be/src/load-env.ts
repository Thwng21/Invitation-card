import { existsSync } from 'node:fs';

// Imported first by main.ts: ESM evaluates imports in order, so .env is loaded
// before any module reads process.env at evaluation time (e.g. ObserveModule).
// Real environment variables take precedence over the file.
if (existsSync('.env')) process.loadEnvFile('.env');
