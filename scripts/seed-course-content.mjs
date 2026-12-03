// Publie le contenu du cours pilote (docs/content/fondamentaux-reseaux) en base.
// Sauvegarde d'abord l'existant dans docs/content/backup/. Relancer est sans danger.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const contentDir = join(root, 'docs', 'content', 'fondamentaux-reseaux');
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

const lessons = [
  ['quest-ce-qu-un-reseau', '01-quest-ce-qu-un-reseau.md'],
  ['modele-osi', '02-modele-osi.md'],
  ['tcp-ip-encapsulation', '03-tcp-ip-encapsulation.md'],
  ['equipements-reseau', '04-equipements-reseau.md'],
];

await mkdir(backupDir, { recursive: true });

const currentLessons = await rest(
  `lessons?select=id,slug,title,content&slug=in.(${lessons.map(([slug]) => slug).join(',')})`,
);
await writeFile(
  join(backupDir, `lessons-${new Date().toISOString().slice(0, 10)}.json`),
  JSON.stringify(currentLessons, null, 2),
  'utf8',
);

const course = (await rest("courses?select=id,slug&slug=eq.fondamentaux-reseaux"))[0];
if (!course) throw new Error('Cours fondamentaux-reseaux introuvable');

const assessment = (
  await rest(`assessments?select=*&course_id=eq.${course.id}`)
)[0];
if (!assessment) throw new Error('Quiz du cours introuvable');

const currentKey = (
  await rest(`assessment_answer_keys?select=*&assessment_id=eq.${assessment.id}`)
)[0];
await writeFile(
  join(backupDir, `assessment-${new Date().toISOString().slice(0, 10)}.json`),
  JSON.stringify({ assessment, answerKey: currentKey }, null, 2),
  'utf8',
);

for (const [slug, file] of lessons) {
  const content = await readFile(join(contentDir, file), 'utf8');
  const rows = await rest(`lessons?slug=eq.${slug}`, {
    method: 'PATCH',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify({ content }),
  });
  if (rows.length !== 1) throw new Error(`${slug}: ${rows.length} ligne(s) mise(s) à jour`);
  console.log(`leçon  ${slug.padEnd(26)} ${content.length} car.`);
}

const quiz = JSON.parse(await readFile(join(contentDir, 'quiz.json'), 'utf8'));

await rest(`assessments?id=eq.${assessment.id}`, {
  method: 'PATCH',
  body: JSON.stringify({
    title: quiz.title,
    instructions: quiz.instructions,
    questions: quiz.questions,
  }),
});

const keyBody = { answers: quiz.answers, explanations: quiz.explanations };
if (currentKey) {
  await rest(`assessment_answer_keys?assessment_id=eq.${assessment.id}`, {
    method: 'PATCH',
    body: JSON.stringify(keyBody),
  });
} else {
  await rest('assessment_answer_keys', {
    method: 'POST',
    body: JSON.stringify([{ assessment_id: assessment.id, ...keyBody }]),
  });
}

console.log(`quiz   ${quiz.questions.length} questions, ${Object.keys(quiz.explanations).length} explications`);
console.log('sauvegarde :', backupDir);
