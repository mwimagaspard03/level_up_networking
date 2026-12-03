// Publie les leçons d'un cours : node scripts/seed-course-content.mjs <course-slug>
// Lit docs/content/<course-slug>/NN-<lesson-slug>.md, sauvegarde l'existant, puis met à jour.
// Le quiz se publie par transaction SQL (contrainte de cohérence des clés), voir build-quiz-sql.mjs.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const courseSlug = process.argv[2];
if (!courseSlug) throw new Error('Usage : node scripts/seed-course-content.mjs <course-slug>');

const root = process.cwd();
const contentDir = join(root, 'docs', 'content', courseSlug);
const backupDir = join(root, 'docs', 'content', 'backup');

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
};

async function rest(path, init = {}) {
  const res = await fetch(`${base}/rest/v1/${path}`, { headers, ...init });
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const files = (await readdir(contentDir))
  .filter((name) => /^\d+-.+\.md$/.test(name))
  .sort();

if (files.length === 0) throw new Error(`Aucune leçon dans ${contentDir}`);

const course = (await rest(`courses?select=id,slug,title&slug=eq.${courseSlug}`))[0];
if (!course) throw new Error(`Cours ${courseSlug} introuvable`);

const slugs = files.map((name) => name.replace(/^\d+-/, '').replace(/\.md$/, ''));
const current = await rest(
  `lessons?select=id,slug,title,content&course_id=eq.${course.id}&slug=in.(${slugs.join(',')})`,
);

for (const slug of slugs) {
  if (!current.some((lesson) => lesson.slug === slug)) {
    throw new Error(`Leçon ${slug} absente du cours ${courseSlug}`);
  }
}

await mkdir(backupDir, { recursive: true });
const stamp = new Date().toISOString().slice(0, 10);
await writeFile(
  join(backupDir, `${courseSlug}-lessons-${stamp}.json`),
  JSON.stringify(current, null, 2),
  'utf8',
);

for (const [index, file] of files.entries()) {
  const slug = slugs[index];
  const content = await readFile(join(contentDir, file), 'utf8');
  const rows = await rest(`lessons?id=eq.${current.find((l) => l.slug === slug).id}`, {
    method: 'PATCH',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify({ content }),
  });
  if (rows.length !== 1) throw new Error(`${slug}: ${rows.length} ligne(s) mise(s) à jour`);
  console.log(`leçon  ${slug.padEnd(28)} ${String(content.length).padStart(6)} car.`);
}

console.log(`cours  ${course.title} · ${files.length} leçons · sauvegarde ${stamp}`);
