import { access, readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const routes = ['index.html','404.html','sborka-pk-krasnodar.html','igrovye-kompyutery-krasnodar.html','apgreyd-i-obsluzhivanie-pk-krasnodar.html','vykup-videokart-i-komplektuyushchih-krasnodar.html','scout-start.html','scout-gamer.html','scout-pro.html','scout-elite.html','privacy-policy.html','pdn-consent.html','terms.html'];
const errors = [];
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const indexedRoutes = new Map();
for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const url = new URL(loc);
  const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  if (indexedRoutes.has(file)) errors.push(`Sitemap duplicates ${file}`);
  indexedRoutes.set(file, url.href);
}
const outputRoutes = new Set([...routes, ...indexedRoutes.keys()]);
for (const route of outputRoutes) {
  const file = path.join('dist', route);
  try {
    const html = await readFile(file, 'utf8');
    if (!html.includes('<title>')) errors.push(`${route}: no title`);
    if (!html.includes('rel="canonical"')) errors.push(`${route}: no canonical`);
    const indexedUrl = indexedRoutes.get(route);
    if (indexedUrl && !html.includes(`rel="canonical" href="${indexedUrl}"`)) {
      errors.push(`${route}: canonical differs from the sitemap`);
    }
    if (indexedUrl && /<meta name="robots" content="[^"]*\bnoindex\b/i.test(html)) {
      errors.push(`${route}: noindex page in the sitemap`);
    }
  } catch { errors.push(`${route}: missing output`); }
}
for (const file of ['dist/robots.txt','dist/sitemap.xml']) {
  try { await access(file); } catch { errors.push(`${file}: missing`); }
}

async function walk(dir) {
  const out=[];
  for (const name of await readdir(dir)) {
    const file=path.join(dir,name); const s=await stat(file);
    if(s.isDirectory()) out.push(...await walk(file)); else out.push([file,s.size]);
  }
  return out;
}
const files=await walk('dist');
const heavy=files.filter(([f,size])=>/\.(png|jpe?g|webp|avif)$/i.test(f)&&size>550_000);
if(heavy.length) errors.push(...heavy.map(([f,s])=>`Heavy built image: ${f} (${s})`));
if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log(JSON.stringify({routes:outputRoutes.size,files:files.length,bytes:files.reduce((n,[,s])=>n+s,0)}));
