// Génère le SQL de publication des examens blancs :
// node scripts/build-exams-sql.mjs <course-slug> [<dossier-contenu>]
// Le fichier produit contient la migration « mode examen » puis les deux épreuves,
// dans une seule transaction idempotente.
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const slug = process.argv[2];
const folder = process.argv[3] ?? 'examens-blancs';
if (!slug) throw new Error('Usage : node scripts/build-exams-sql.mjs <course-slug> [<dossier>]');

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

function stableId(seed) {
  const hex = createHash('sha256').update(seed).digest('hex');
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `5${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}

const collator = (a, b) => a.localeCompare(b, 'fr');
const files = (await readdir(join(root, 'docs', 'content', folder)))
  .filter((name) => /^exam-\d+\.json$/.test(name))
  .sort(collator);

if (files.length === 0) throw new Error(`Aucun exam-*.json dans docs/content/${folder}`);

const course = (await rest(`courses?select=id,slug,title&slug=eq.${slug}`))[0];
if (!course) throw new Error(`Cours ${slug} introuvable`);

const tag = '$exam$';
const lit = (value) => tag + value + tag;
const blocks = [];
const summary = [];

for (const [position, file] of files.entries()) {
  const exam = JSON.parse(await readFile(join(root, 'docs', 'content', folder, file), 'utf8'));
  const problems = [];
  const ids = new Set();

  if (!Array.isArray(exam.questions) || exam.questions.length < 1 || exam.questions.length > 100) {
    problems.push('nombre de questions hors 1..100');
  }
  if (String(exam.title ?? '').length > 160) problems.push('titre > 160');
  if (String(exam.instructions ?? '').length > 2000) problems.push('consignes > 2000');
  if (
    !Number.isInteger(exam.time_limit_seconds) ||
    exam.time_limit_seconds < 60 ||
    exam.time_limit_seconds > 14400
  ) {
    problems.push('durée hors 60..14400');
  }

  for (const question of exam.questions ?? []) {
    if (ids.has(question.id)) problems.push(`${question.id} dupliqué`);
    ids.add(question.id);
    if (!/^[a-zA-Z0-9_-]{1,32}$/.test(question.id ?? '')) problems.push(`${question.id} id invalide`);
    if (typeof question.prompt !== 'string' || question.prompt.trim().length < 1 || question.prompt.length > 1000) {
      problems.push(`${question.id} énoncé invalide`);
    }
    if (question.type === 'single_choice') {
      const options = question.options ?? [];
      if (!Array.isArray(options) || options.length < 2 || options.length > 6) {
        problems.push(`${question.id} options hors 2..6`);
      }
      const optionIds = new Set();
      for (const option of options) {
        if (optionIds.has(option.id)) problems.push(`${question.id} option ${option.id} dupliquée`);
        optionIds.add(option.id);
        if (typeof option.text !== 'string' || option.text.trim().length < 1 || option.text.length > 200) {
          problems.push(`${question.id} texte d’option invalide`);
        }
      }
      if (!optionIds.has(exam.answers[question.id])) {
        problems.push(`${question.id} réponse absente des options`);
      }
    } else if (question.type === 'short_answer') {
      if (question.options !== undefined) problems.push(`${question.id} short_answer avec options`);
    } else {
      problems.push(`${question.id} type inconnu`);
    }
  }

  const answerIds = Object.keys(exam.answers ?? {});
  const explanationIds = Object.keys(exam.explanations ?? {});
  if (answerIds.length !== ids.size || explanationIds.length !== ids.size) {
    problems.push('clés ou explications incomplètes');
  }
  for (const id of ids) {
    if (typeof exam.explanations[id] !== 'string' || exam.explanations[id].length > 500) {
      problems.push(`${id} explication absente ou > 500`);
    }
  }
  if (JSON.stringify(exam).includes(tag)) problems.push('contenu contenant le délimiteur SQL');

  if (problems.length > 0) {
    throw new Error(`${file}: ${problems.join(' · ')}`);
  }

  const assessmentId = stableId(`${slug}:${position}:${file}`);
  blocks.push(
    `-- ${exam.title} · ${exam.questions.length} questions · ${Math.round(exam.time_limit_seconds / 60)} min`,
    'INSERT INTO public.assessments',
    '  (id, course_id, lesson_id, title, instructions, questions, status, time_limit_seconds)',
    'VALUES',
    `  ('${assessmentId}', '${course.id}', NULL, ${lit(exam.title)}, ${lit(exam.instructions)},`,
    `   ${lit(JSON.stringify(exam.questions))}::jsonb, 'published', ${exam.time_limit_seconds})`,
    'ON CONFLICT (id) DO UPDATE',
    '   SET course_id = EXCLUDED.course_id,',
    '       lesson_id = NULL,',
    '       title = EXCLUDED.title,',
    '       instructions = EXCLUDED.instructions,',
    '       questions = EXCLUDED.questions,',
    '       status = \'published\',',
    '       time_limit_seconds = EXCLUDED.time_limit_seconds,',
    '       updated_at = now();',
    '',
    'INSERT INTO public.assessment_answer_keys (assessment_id, answers, explanations)',
    `VALUES ('${assessmentId}', ${lit(JSON.stringify(exam.answers))}::jsonb, ${lit(JSON.stringify(exam.explanations))}::jsonb)`,
    'ON CONFLICT (assessment_id) DO UPDATE',
    '   SET answers = EXCLUDED.answers,',
    '       explanations = EXCLUDED.explanations,',
    '       updated_at = now();',
    '',
  );
  summary.push(`${exam.title}: ${exam.questions.length} questions`);
}

const migration = await readFile(
  join(root, 'supabase', 'migrations', '20261204000100_assessment_exam_mode.sql'),
  'utf8',
);
const schema = migration
  .replace(/BEGIN;/, '')
  .replace(/COMMIT;\s*$/, '')
  .trim();

const sql = [
  '-- Examens blancs : schéma « mode examen » + épreuves, en une transaction.',
  '-- Idempotent : les même identifiants stables sont réutilisés à chaque génération.',
  'BEGIN;',
  '',
  '-- --------------------------------------------------------------------------',
  '-- 1. Schéma : durée, 100 questions, réponses partielles',
  '-- --------------------------------------------------------------------------',
  schema,
  '',
  '-- --------------------------------------------------------------------------',
  '-- 2. Épreuves',
  '-- --------------------------------------------------------------------------',
  ...blocks,
  'COMMIT;',
  '',
].join('\n');

await mkdir(join(root, 'supabase', 'manual'), { recursive: true });
const stamp = new Date().toISOString().slice(0, 10);
const out = join(root, 'supabase', 'manual', `${stamp}-examens-${slug}.sql`);
await writeFile(out, sql, 'utf8');

const back = await readFile(out, 'utf8');
if (back !== sql) throw new Error('relecture différente du fichier écrit');
if (back.includes('\\$')) throw new Error('dollar échappé détecté');
if (!back.includes('BEGIN;') || !back.includes('COMMIT;')) throw new Error('transaction incomplète');
if ((back.match(/INSERT INTO public\.assessments/g) ?? []).length !== files.length) {
  throw new Error('nombre d’examens incohérent');
}

console.log(`OK ${back.length} car. · ${summary.join(' · ')}`);
console.log(out);
