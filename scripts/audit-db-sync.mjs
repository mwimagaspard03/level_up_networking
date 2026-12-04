// Compare le contenu local (docs/content/*/quiz.json) et la base Supabase.
// node scripts/audit-db-sync.mjs
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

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
if (!base || !key) throw new Error('URL ou clé Supabase absente');

const headers = { apikey: key, Authorization: `Bearer ${key}` };
const get = async (path) => {
  const res = await fetch(`${base}/rest/v1/${path}`, { headers });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
};

const contentDir = join(root, 'docs', 'content');
const folders = (await readdir(contentDir, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const courses = await get('courses?select=id,slug,status');
const bySlug = new Map(courses.map((course) => [course.slug, course]));
const report = [];

for (const folder of folders.filter((name) => name !== 'backup').sort()) {
  const course = bySlug.get(folder);
  if (!course) {
    report.push(`${folder}: cours absent de la base`);
    continue;
  }
  const lessonsLocal = (await readdir(join(contentDir, folder))).filter((name) => name.endsWith('.md')).length;
  const lessonsDb = await get(`lessons?select=id,slug,content&course_id=eq.${course.id}`);
  if (lessonsLocal !== lessonsDb.length) {
    report.push(`${folder}: ${lessonsLocal} leçons locales, ${lessonsDb.length} en base`);
  }
  const normalize = (text) => text.replace(/\r\n/g, '\n').trimEnd();
  for (const name of await readdir(join(contentDir, folder))) {
    if (!name.endsWith('.md')) continue;
    const slug = name.replace(/^\d+-/, '').replace(/\.md$/, '');
    const local = normalize(await readFile(join(contentDir, folder, name), 'utf8'));
    const remote = lessonsDb.find((lesson) => lesson.slug === slug);
    if (!remote) {
      report.push(`${folder}/${slug}: leçon absente de la base`);
    } else if (normalize(remote.content) !== local) {
      report.push(`${folder}/${slug}: contenu local ≠ base`);
    }
  }

  let quiz;
  try {
    quiz = JSON.parse(await readFile(join(contentDir, folder, 'quiz.json'), 'utf8'));
  } catch {
    continue;
  }
  const assessments = await get(`assessments?select=id,questions,status&course_id=eq.${course.id}`);
  if (assessments.length !== 1) {
    report.push(`${folder}: ${assessments.length} évaluations en base`);
    continue;
  }
  const assessment = assessments[0];
  if (assessment.status !== 'published') report.push(`${folder}: évaluation ${assessment.status}`);

  const sameQuestions =
    JSON.stringify(assessment.questions) === JSON.stringify(quiz.questions);
  if (!sameQuestions) report.push(`${folder}: questions locales ≠ base`);

  const keys = await get(`assessment_answer_keys?select=answers,explanations&assessment_id=eq.${assessment.id}`);
  if (keys.length !== 1) {
    report.push(`${folder}: ${keys.length} clés de réponses`);
    continue;
  }
  if (JSON.stringify(keys[0].answers) !== JSON.stringify(quiz.answers)) {
    report.push(`${folder}: réponses locales ≠ base`);
  }
  if (JSON.stringify(keys[0].explanations) !== JSON.stringify(quiz.explanations)) {
    report.push(`${folder}: explications locales ≠ base`);
  }
}

const totalLessons = (await get('lessons?select=id')).length;
const totalAssessments = (await get('assessments?select=id')).length;
const questions = (await get('assessments?select=questions')).reduce(
  (sum, row) => sum + row.questions.length,
  0,
);

console.log(`base: ${courses.length} cours · ${totalLessons} leçons · ${totalAssessments} évaluations · ${questions} questions`);
console.log(report.length === 0 ? 'SYNC OK' : `écarts ${report.length}:\n${report.map((line) => ` - ${line}`).join('\n')}`);
