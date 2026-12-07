import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, process.argv[2] ?? 'dist');
const rawAccounts = process.env.WEDDING_GIFT_ACCOUNTS;
let accounts = { groom: [], bride: [] };

if (rawAccounts) {
  try {
    accounts = JSON.parse(rawAccounts);
  } catch {
    throw new Error('WEDDING_GIFT_ACCOUNTS must be valid JSON.');
  }
  for (const side of ['groom', 'bride']) {
    if (!Array.isArray(accounts?.[side]) || accounts[side].some((entry) =>
      !entry || ['holder', 'bank', 'number'].some((field) => typeof entry[field] !== 'string' || !entry[field].trim()) ||
      (entry.role !== undefined && typeof entry.role !== 'string')
    )) {
      throw new Error(`WEDDING_GIFT_ACCOUNTS has invalid entries for ${side}.`);
    }
  }
}

await build({ root, build: { outDir: output } });
writeFileSync(join(output, 'gift-accounts.json'), JSON.stringify(accounts));
