import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const BASE_URL = 'https://kananpandit.vercel.app';
const ROOT = process.cwd();
const EXCLUDED = new Set(['404.html', 'analytics.html']);
const PRIORITY_ORDER = [
  'index.html',
  'about.html',
  'education.html',
  'skills.html',
  'projects.html',
  'experience.html',
  'case-studies.html',
  'business.html',
  'hub-products.html',
  'hub-clients.html',
  'hub-students.html',
  'hub-research.html',
  'hub-startups.html',
  'contact.html',
  'privacy.html',
  'daily-tools.html',
  'blog.html'
];

function getLastMod(relPath) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', relPath], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {}
  return statSync(join(ROOT, relPath)).mtime.toISOString().slice(0, 10);
}

const rootPages = readdirSync(ROOT)
  .filter(name => name.endsWith('.html') && !EXCLUDED.has(name) && !/^google[a-f0-9]+\.html$/i.test(name))
  .sort((a, b) => {
    const ia = PRIORITY_ORDER.indexOf(a);
    const ib = PRIORITY_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

const studioRedirects = new Set(['pdf-compressor.html','pdf-organizer.html','pdf-unlocker.html','pdf-nup.html','passport-sheet.html','signature-cleaner.html','privacy-blur.html','id-card-sheet.html','photo-sign-joiner.html','self-attested.html','qr-scanner.html','whatsapp-direct.html','receipt-cash.html','cheque-helper.html','notice-maker.html','ats-checker.html','letter-maker.html']);
const toolPages = readdirSync(join(ROOT, 'tools'))
  .filter(name => name.endsWith('.html') && !studioRedirects.has(name))
  .sort()
  .map(name => `tools/${name}`);

const urls = [...rootPages, ...toolPages].map(relPath => {
  const loc = relPath === 'index.html' ? `${BASE_URL}/` : `${BASE_URL}/${relPath}`;
  const lastmod = getLastMod(relPath);
  return `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod></url>`;
});

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls,
  '</urlset>',
  ''
].join('\n');

writeFileSync(join(ROOT, 'sitemap.xml'), xml, 'utf8');
console.log(`Generated sitemap.xml with ${urls.length} URLs.`);
