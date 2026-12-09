import { access, readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const routes = ['index.html','404.html','sborka-pk-krasnodar.html','igrovye-kompyutery-krasnodar.html','apgreyd-i-obsluzhivanie-pk-krasnodar.html','vykup-videokart-i-komplektuyushchih-krasnodar.html','scout-start.html','scout-gamer.html','scout-pro.html','scout-elite.html','privacy-policy.html','pdn-consent.html','terms.html'];
const errors = [];
const localServices = ["remont-kompyuterov-krasnodar.html","diagnostika-kompyutera-krasnodar.html","chistka-kompyutera-krasnodar.html","skupka-kompyuterov-krasnodar.html","trade-in-kompyuterov-krasnodar.html"];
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
for (const route of localServices) {
  const html = await readFile(path.join('dist', route), 'utf8');
  if ((html.match(/<h1\b/g) || []).length !== 1) errors.push(route + ': expected one H1');
  if (!html.includes('application/ld+json') || !html.includes('tel:+79531171331')) errors.push(route + ': missing service schema or contact');
  if (!indexedRoutes.has(route)) errors.push(route + ': not indexed in sitemap');
  const homepage = await readFile('dist/index.html', 'utf8');
  if (!homepage.includes('href="/' + route + '"')) errors.push(route + ': missing homepage link');
}
for (const file of ['dist/robots.txt','dist/sitemap.xml']) {
  try { await access(file); } catch { errors.push(`${file}: missing`); }
}

const reviews = JSON.parse(await readFile('src/data/reviews.json', 'utf8'));
const originals = reviews.flatMap(review => review.originalUrl ? [review.originalUrl] : []);
const texts = reviews.map(review => review.text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''));
if (new Set(reviews.map(review => review.id)).size !== reviews.length ||
    new Set(texts).size !== reviews.length || new Set(originals).size !== originals.length) {
  errors.push('Review data contains duplicate IDs, texts or originals');
}
if (reviews.some(review => review.publishedAt && !Number.isFinite(Date.parse(review.publishedAt)))) {
  errors.push('Review data contains an invalid publication date');
}

const byDate = date => date === null ? -Infinity : Date.parse(date);
const sortedReviews = [...reviews].sort((a, b) => byDate(b.publishedAt) - byDate(a.publishedAt));
const confirmedReviews = sortedReviews.filter(review => review.publishedAt && review.originalUrl);
for (const [file, expected] of [
  ['index.html', confirmedReviews.slice(0, 10)],
  ['otzyvy.html', sortedReviews],
]) {
  const html = await readFile(path.join('dist', file), 'utf8');
  const cards = [...html.matchAll(/<article\b[^>]*data-review-id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
  if (cards.length !== expected.length || cards.some(([, id, markup], i) =>
    id !== expected[i].id ||
    (markup.match(/<time\b[^>]*datetime="([^"]+)"/)?.[1] ?? null) !== expected[i].publishedAt
  )) errors.push(`${file}: review dates, order or selection differ from the data`);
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
