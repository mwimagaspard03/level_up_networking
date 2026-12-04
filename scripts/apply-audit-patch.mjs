// Applique les deux corrections d'audit qui touchent des évaluations publiées.
// Chaque PATCH est cohérent à lui seul : mêmes identifiants de questions, mêmes clés.
// node scripts/apply-audit-patch.mjs
import { readFile } from 'node:fs/promises';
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

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation',
};

async function request(path, init = {}) {
  const res = await fetch(`${base}/rest/v1/${path}`, { headers, ...init });
  if (!res.ok) throw new Error(`${path} -> ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const quiz = JSON.parse(
  await readFile(join(root, 'docs', 'content', 'wifi-ccna', 'quiz.json'), 'utf8'),
);
const exam = JSON.parse(
  await readFile(join(root, 'docs', 'content', 'examens-blancs', 'exam-1.json'), 'utf8'),
);

const wifiCourse = (await request('courses?select=id&slug=eq.wifi-ccna'))[0];
const wifiAssessment = (await request(`assessments?select=id&course_id=eq.${wifiCourse.id}`))[0];

await request(`assessments?id=eq.${wifiAssessment.id}`, {
  method: 'PATCH',
  body: JSON.stringify({ questions: quiz.questions }),
});
await request(`assessment_answer_keys?assessment_id=eq.${wifiAssessment.id}`, {
  method: 'PATCH',
  body: JSON.stringify({ answers: quiz.answers, explanations: quiz.explanations }),
});

const examCourse = (await request('courses?select=id&slug=eq.examens-blancs'))[0];
const examAssessment = (
  await request(`assessments?select=id,title&course_id=eq.${examCourse.id}&order=title`)
).find((row) => row.title === exam.title);
const examKey = (await request(
  `assessment_answer_keys?select=explanations&assessment_id=eq.${examAssessment.id}`,
))[0];
examKey.explanations.q33 = exam.explanations.q33;
await request(`assessment_answer_keys?assessment_id=eq.${examAssessment.id}`, {
  method: 'PATCH',
  body: JSON.stringify({ explanations: examKey.explanations }),
});

const wifiBack = (await request(`assessments?select=questions&id=eq.${wifiAssessment.id}`))[0];
const wifiKeyBack = (
  await request(
    `assessment_answer_keys?select=answers,explanations&assessment_id=eq.${wifiAssessment.id}`,
  )
)[0];
const examBack = (
  await request(
    `assessment_answer_keys?select=explanations&assessment_id=eq.${examAssessment.id}`,
  )
)[0];

const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const checks = {
  'wifi questions': same(wifiBack.questions, quiz.questions),
  'wifi answers': same(wifiKeyBack.answers, quiz.answers),
  'wifi explications': same(wifiKeyBack.explanations, quiz.explanations),
  'examen q33': examBack.explanations.q33 === exam.explanations.q33,
};
console.log(checks);
if (Object.values(checks).some((value) => !value)) throw new Error('vérification après écriture échouée');
console.log('PATCH OK');
