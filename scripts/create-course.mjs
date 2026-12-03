// Crée un cours et ses leçons depuis docs/content/<slug>/NN-<lesson>.md
// Usage : node scripts/create-course.mjs <slug> "<titre>" "<description>" <catégorie>
// Catégories : networking_fundamentals | ipv4_subnetting | ipv6 | switching | routing | packet_tracer
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const [slug, title, description, category] = process.argv.slice(2);
if (!slug || !title || !description || !category) {
  throw new Error('Usage : node scripts/create-course.mjs <slug> "<titre>" "<description>" <catégorie>');
}

const root = process.cwd();
const contentDir = join(root, 'docs', 'content', slug);

const env = Object.fromEntries(
  (await readFile(join(root, '.env.local'), 'utf8'))
    .split(/\r?\n/)
    .filter((line) => line.includes('=') && !line.trimStart().startsWith('#'))
    .map((line) => {
      const at = line.indexOf('=');
      return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
    }),
);

const base = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SECRET_KEY;
if (!base || !key) throw new Error('URL ou clé Supabase absente de .env.local');

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
};

async function rest(path, init = {}) {
  const res = await fetch(`${base}/rest/v1/${path}`, { headers, ...init });
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const existing = await rest(`courses?select=id&slug=eq.${slug}`);
if (existing.length > 0) throw new Error(`Le cours ${slug} existe déjà (${existing[0].id})`);

const files = (await readdir(contentDir))
  .filter((name) => /^\d+-.+\.md$/.test(name))
  .sort();
if (files.length === 0) throw new Error(`Aucune leçon dans ${contentDir}`);

const course = (
  await rest('courses', {
    method: 'POST',
    body: JSON.stringify({ slug, title, description, category, status: 'published' }),
  })
)[0];

const rows = [];
for (const [index, file] of files.entries()) {
  const content = await readFile(join(contentDir, file), 'utf8');
  const lessonSlug = file.replace(/^\d+-/, '').replace(/\.md$/, '');
  const heading = content.match(/^#\s+(.+)$/m);
  const lessonTitle = heading ? heading[1].trim() : lessonSlug;
  const lesson = (
    await rest('lessons', {
      method: 'POST',
      body: JSON.stringify({
        course_id: course.id,
        slug: lessonSlug,
        title: lessonTitle,
        content,
        sort_order: index + 1,
        status: 'published',
      }),
    })
  )[0];
  rows.push({ slug: lesson.slug, title: lesson.title, id: lesson.id });
}

console.log(`cours  ${course.title}  ${course.id}`);
for (const row of rows) console.log(`leçon  ${row.slug.padEnd(28)} ${row.id}  ${row.title}`);
