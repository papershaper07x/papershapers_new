import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { extname, join } from 'node:path';

// The Play source stays independently runnable; only browser assets enter Next's public tree.
const source = join(process.cwd(), 'play');
const destination = join(process.cwd(), 'public', 'play');
await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
async function copyAssets(from, to) {
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const src = join(from, entry.name), dest = join(to, entry.name);
    if (entry.isDirectory()) { await mkdir(dest, { recursive: true }); await copyAssets(src, dest); }
    else if (['.html', '.css', '.js', '.mjs'].includes(extname(entry.name)) && !entry.name.includes('.test.')) await cp(src, dest);
  }
}
await copyAssets(source, destination);
console.log('Prepared static Play assets for Next.js.');
