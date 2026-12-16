import { existsSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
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
const photos = 'assets/photos';
await Promise.all(['open.jpeg', 'end.jpeg', 'og.jpeg'].map((file) => {
  const original = join(output, photos, file);
  if (!existsSync(original)) return;
  const photo = sharp(join(root, 'public', photos, file)).autoOrient();
  if (file === 'og.jpeg') {
    photo.resize(1200, 630, { position: 'attention' });
  } else {
    photo.resize({ width: 1200, withoutEnlargement: true });
  }
  return photo.jpeg({ quality: 88, mozjpeg: true }).toFile(original)
    .then(() => renameSync(original, original.replace(/\.jpeg$/, '.jpg')));
}));
writeFileSync(join(output, 'gift-accounts.json'), JSON.stringify(accounts));
