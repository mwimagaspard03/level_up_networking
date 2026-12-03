// Génère le SQL de publication des quiz : node scripts/build-quiz-sql.mjs <slug> [<slug>…]
// Une seule transaction : la contrainte de cohérence questions/clés est différée au COMMIT.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

const slugs = process.argv.slice(2);
if (slugs.length === 0) throw new Error('Usage : node scripts/build-quiz-sql.mjs <course-slug> [...]');

const root = process.cwd();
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

const headers = { apikey: key, Authorization: `Bearer ${key}` };

async function rest(path) {
  const res = await fetch(`${base}/rest/v1/${path}`, { headers });
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`);
  return res.json();
}

const tag = '$quiz$';
const lit = (value) => tag + value + tag;
const blocks = [];
const summary = [];

for (const slug of slugs) {
  const quiz = JSON.parse(await readFile(join(root, 'docs', 'content', slug, 'quiz.json'), 'utf8'));
  const course = (await rest(`courses?select=id,slug&slug=eq.${slug}`))[0];
  if (!course) throw new Error(`Cours ${slug} introuvable`);
  const assessment = (await rest(`assessments?select=id,title&course_id=eq.${course.id}`))[0];

  if (quiz.questions.length !== Object.keys(quiz.answers).length) {
    throw new Error(`${slug}: questions et réponses de tailles différentes`);
  }

  if (!assessment) {
    const id = randomUUID();
    blocks.push(
      `-- ${quiz.title} (création)`,
      'INSERT INTO public.assessments (id, course_id, title, instructions, questions, status)',
      `VALUES ('${id}', '${course.id}', ${lit(quiz.title)}, ${lit(quiz.instructions)},`,
      `        ${lit(JSON.stringify(quiz.questions))}::jsonb, 'published');`,
      '',
      'INSERT INTO public.assessment_answer_keys (assessment_id, answers, explanations)',
      `VALUES ('${id}', ${lit(JSON.stringify(quiz.answers))}::jsonb, ${lit(JSON.stringify(quiz.explanations))}::jsonb);`,
      '',
    );
    summary.push(`${slug}: ${quiz.questions.length} questions (création)`);
    continue;
  }

  blocks.push(
    `-- ${quiz.title}`,
    'UPDATE public.assessments',
    `   SET title = ${lit(quiz.title)},`,
    `       instructions = ${lit(quiz.instructions)},`,
    `       questions = ${lit(JSON.stringify(quiz.questions))}::jsonb`,
    ` WHERE id = '${assessment.id}';`,
    '',
    'INSERT INTO public.assessment_answer_keys (assessment_id, answers, explanations)',
    `VALUES ('${assessment.id}', ${lit(JSON.stringify(quiz.answers))}::jsonb, ${lit(JSON.stringify(quiz.explanations))}::jsonb)`,
    'ON CONFLICT (assessment_id) DO UPDATE',
    '   SET answers = EXCLUDED.answers,',
    '       explanations = EXCLUDED.explanations,',
    '       updated_at = now();',
    '',
  );
  summary.push(`${slug}: ${quiz.questions.length} questions`);
}

const sql = [
  '-- Quiz : publication atomique (questions, clés, explications).',
  '-- La contrainte de cohérence est vérifiée au COMMIT, pas à chaque instruction.',
  'BEGIN;',
  '',
  ...blocks,
  'COMMIT;',
  '',
].join('\n');

await mkdir(join(root, 'supabase', 'manual'), { recursive: true });
const stamp = new Date().toISOString().slice(0, 10);
const out = join(root, 'supabase', 'manual', `${stamp}-quiz-${slugs.join('-')}.sql`);
await writeFile(out, sql, 'utf8');

const back = await readFile(out, 'utf8');
if (back !== sql) throw new Error('relecture différente du fichier écrit');
if (back.includes('\\$')) throw new Error('dollar échappé détecté');
if (!back.includes('BEGIN;') || !back.includes('COMMIT;')) throw new Error('transaction incomplète');
if ((back.match(/UPDATE public\.assessments|INSERT INTO public\.assessments/g) ?? []).length !== slugs.length) {
  throw new Error('nombre de quiz incohérent');
}

console.log(`OK ${back.length} car. · ${summary.join(' · ')}`);
console.log(out);
