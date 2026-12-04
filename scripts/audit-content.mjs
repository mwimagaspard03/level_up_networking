// Audit structurel du contenu : node scripts/audit-content.mjs
// Vérifie les 9 blocs imposés par docs/CONTENT_SPEC.md, la lisibilité et les quiz.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const contentDir = join(root, 'docs', 'content');

const REQUIRED = [
  [/^##\s+(?:\d+\.\s*)?Objectifs/im, 'Objectifs'],
  [/^##\s+(?:\d+\.\s*)?Pr[ée]requis/im, 'Prérequis'],
  [/^##\s+(?:\d+\.\s*)?R[ée]sum[ée]/im, 'Résumé'],
  [/^##\s+(?:\d+\.\s*)?V[ée]rifie ta compr[ée]hension/im, 'Questions'],
  [/exemple\s+chiffr[ée]/i, 'Exemple chiffré'],
  [/erreurs\s+fr[ée]quentes/i, 'Erreurs fréquentes'],
];

const lessons = [];
const problems = [];
const courses = [];
// Formats volontairement différents du standard « leçon ».
const EXEMPT = new Set(['fiches-revision', 'examens-blancs']);

for (const entry of await readdir(contentDir, { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name === 'backup') continue;
  const dir = join(contentDir, entry.name);
  const names = (await readdir(dir)).filter((name) => name.endsWith('.md')).sort();
  const quizFile = (await readdir(dir)).includes('quiz.json') ? join(dir, 'quiz.json') : null;
  courses.push({ slug: entry.name, lessons: names.length, quiz: Boolean(quizFile) });

  for (const name of names) {
    const text = await readFile(join(dir, name), 'utf8');
    const words = text.split(/\s+/).filter(Boolean).length;
    const fences = (text.match(/^```/gm) ?? []).length;
    const blocks = (text.match(/^```[^\n]*\n[\s\S]*?^```/gm) ?? []).length;
    const tables = (text.match(/^\s*\|.*\|\s*$/gm) ?? []).length;
    const images = (text.match(/!\[[^\]]*\]\(/g) ?? []).length;
    const bold = (text.match(/\*\*/g) ?? []).length;
    const h2 = (text.match(/^##\s+/gm) ?? []).length;
    const missing = REQUIRED.filter(([re]) => !re.test(text)).map(([, label]) => label);

    const row = { course: entry.name, file: name, words, blocks, tables, images, bold, h2, missing };
    lessons.push(row);

    if (words < 1700) problems.push(`${entry.name}/${name}: ${words} mots (< 1700)`);
    if (words > 2600) problems.push(`${entry.name}/${name}: ${words} mots (> 2600)`);
    if (fences % 2 !== 0) problems.push(`${entry.name}/${name}: fences impaires`);
    if (blocks < 3) problems.push(`${entry.name}/${name}: ${blocks} blocs de code (< 3)`);
    if (tables > 0) problems.push(`${entry.name}/${name}: ${tables} ligne(s) de tableau`);
    if (images > 0) problems.push(`${entry.name}/${name}: ${images} image(s)`);
    if (missing.length && !EXEMPT.has(entry.name)) {
      problems.push(`${entry.name}/${name}: manque ${missing.join(', ')}`);
    }
  }

  if (quizFile) {
    const quiz = JSON.parse(await readFile(quizFile, 'utf8'));
    const qs = quiz.questions ?? [];
    if (qs.length !== 10) problems.push(`${entry.name}/quiz.json: ${qs.length} questions`);
    const ids = new Set();
    for (const q of qs) {
      if (ids.has(q.id)) problems.push(`${entry.name}/quiz.json: ${q.id} dupliqué`);
      ids.add(q.id);
      if (!q.prompt || q.prompt.length > 1000) problems.push(`${entry.name}/quiz.json: ${q.id} énoncé`);
      if (q.type === 'single_choice') {
        const opts = q.options ?? [];
        if (opts.length < 2 || opts.length > 6) problems.push(`${entry.name}/quiz.json: ${q.id} options`);
        const oids = new Set(opts.map((o) => o.id));
        if (oids.size !== opts.length) problems.push(`${entry.name}/quiz.json: ${q.id} options dupliquées`);
        if (!oids.has(quiz.answers?.[q.id])) problems.push(`${entry.name}/quiz.json: ${q.id} réponse hors options`);
      } else if (q.type === 'short_answer') {
        if (q.options) problems.push(`${entry.name}/quiz.json: ${q.id} options interdites`);
      } else {
        problems.push(`${entry.name}/quiz.json: ${q.id} type ${q.type}`);
      }
      if (!quiz.explanations?.[q.id]) problems.push(`${entry.name}/quiz.json: ${q.id} sans explication`);
      if ((quiz.explanations?.[q.id] ?? '').length > 500) problems.push(`${entry.name}/quiz.json: ${q.id} explication > 500`);
    }
    const answerCount = Object.keys(quiz.answers ?? {}).length;
    if (answerCount !== qs.length) problems.push(`${entry.name}/quiz.json: ${answerCount} réponses pour ${qs.length} questions`);
  } else if (entry.name !== 'examens-blancs') {
    problems.push(`${entry.name}: quiz.json absent`);
  }
}

const wordList = lessons.map((row) => row.words).sort((a, b) => a - b);
const median = wordList[Math.floor(wordList.length / 2)];
const stats = {
  courses: courses.length,
  lessons: lessons.length,
  wordsMin: wordList[0],
  wordsMedian: median,
  wordsMax: wordList[wordList.length - 1],
  thinLessons: lessons.filter((row) => row.words < 1800).map((row) => `${row.course}/${row.file} ${row.words}`),
  boldLessons: lessons.filter((row) => row.bold > 0).map((row) => `${row.course}/${row.file} ${row.bold}`),
};

console.log(JSON.stringify({ stats, problems, courses }, null, 1));
