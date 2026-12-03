// Génère le SQL de publication du quiz (transaction unique, contrainte différée).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const quiz = JSON.parse(
  await readFile(join(root, 'docs', 'content', 'fondamentaux-reseaux', 'quiz.json'), 'utf8'),
);
const assessmentId = '949ea295-6ce0-40f3-98dc-af66d95bef06';
const tag = '$quiz$';
const lit = (value) => tag + value + tag;

const sql = [
  '-- Quiz du cours fondamentaux-reseaux : 10 questions, clés et explications.',
  '-- Une seule transaction : la contrainte de cohérence est vérifiée au COMMIT.',
  'BEGIN;',
  '',
  'UPDATE public.assessments',
  `   SET title = ${lit(quiz.title)},`,
  `       instructions = ${lit(quiz.instructions)},`,
  `       questions = ${lit(JSON.stringify(quiz.questions))}::jsonb`,
  ` WHERE id = '${assessmentId}';`,
  '',
  'UPDATE public.assessment_answer_keys',
  `   SET answers = ${lit(JSON.stringify(quiz.answers))}::jsonb,`,
  `       explanations = ${lit(JSON.stringify(quiz.explanations))}::jsonb,`,
  '       updated_at = now()',
  ` WHERE assessment_id = '${assessmentId}';`,
  '',
  'COMMIT;',
  '',
].join('\n');

await mkdir(join(root, 'supabase', 'manual'), { recursive: true });
const out = join(root, 'supabase', 'manual', '2026-12-03-quiz-fondamentaux.sql');
await writeFile(out, sql, 'utf8');

const back = await readFile(out, 'utf8');
if (back !== sql) throw new Error('relecture différente du fichier écrit');
if (back.includes('\\$')) throw new Error('dollar échappé détecté');
if (!back.includes('Fondamentaux réseau')) throw new Error('accents perdus');

console.log(`OK ${back.length} car. · ${quiz.questions.length} questions · tag ${tag}`);
