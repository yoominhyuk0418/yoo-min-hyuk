import { cpSync, mkdirSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const output = new URL('dist/', root);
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

mkdirSync(output, { recursive: true });
for (const path of ['index.html', 'styles.css', 'invitation.js', 'wedding.js', 'assets']) {
  cpSync(new URL(path, root), new URL(path, output), { recursive: true });
}
writeFileSync(new URL('gift-accounts.json', output), JSON.stringify(accounts));
