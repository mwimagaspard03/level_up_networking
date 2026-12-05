import { Fragment, type ReactNode } from 'react';
import CodeBlock from '@/src/components/lesson/CodeBlock';

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\((https?:\/\/[^\s)]+)\))/g;

function inline(text: string, key: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let index = 0;
  let match: RegExpExecArray | null;

  INLINE.lastIndex = 0;
  while ((match = INLINE.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    const nodeKey = `${key}-i${index++}`;
    if (token.startsWith('**')) {
      nodes.push(<strong key={nodeKey}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('`')) {
      nodes.push(<code key={nodeKey}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('[')) {
      const label = token.slice(1, token.indexOf(']'));
      nodes.push(
        <a key={nodeKey} href={match[2]} target="_blank" rel="noreferrer noopener">
          {label}
        </a>,
      );
    } else {
      nodes.push(<em key={nodeKey}>{token.slice(1, -1)}</em>);
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function paragraph(lines: string[], key: string): ReactNode {
  return (
    <p key={key}>
      {lines.map((line, index) => (
        <Fragment key={`${key}-l${index}`}>
          {index > 0 ? <br /> : null}
          {inline(line, `${key}-l${index}`)}
        </Fragment>
      ))}
    </p>
  );
}

const isBlockStart = (line: string) =>
  /^\s*(#{1,3}\s|```|>\s?|[-*]\s+|\d+[.)]\s+|\|)/.test(line) ||
  /^\s*(-{3,}|\*{3,})\s*$/.test(line);

/** Découpe une ligne de tableau Markdown en cellules. */
function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

/** Ligne de séparation d'un tableau : | --- | :---: | ---: | */
function isTableSeparator(line: string): boolean {
  if (!line.includes('|')) return false;
  const cells = splitTableRow(line).filter((cell) => cell.length > 0);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function tableAlign(cell: string): 'left' | 'center' | 'right' {
  const trimmed = cell.trim();
  if (trimmed.startsWith(':') && trimmed.endsWith(':')) return 'center';
  if (trimmed.endsWith(':')) return 'right';
  return 'left';
}

/** Identifiant stable pour ancrer un titre de leçon. */
export function headingId(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\*\*|`|\[|\]|\([^)]*\)/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

export type LessonHeading = { id: string; text: string };

/** Liste les sections de niveau 2 d'une leçon, sans le titre du document. */
export function extractLessonHeadings(
  source: string | null | undefined,
): LessonHeading[] {
  const lines = (source ?? '').replace(/\r\n/g, '\n').split('\n');
  const headings: LessonHeading[] = [];
  const seen = new Map<string, number>();

  for (const line of lines) {
    const match = line.match(/^\s*##\s+(.*)$/);
    if (!match) continue;
    const raw = match[1].trim();
    const text = raw.replace(/\*\*/g, '').replace(/`/g, '');
    const base = headingId(text);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    headings.push({ id: count > 1 ? `${base}-${count}` : base, text });
  }

  return headings;
}

export type LessonSummary = {
  body: string;
  summary: string | null;
  summaryTitle: string | null;
  after: string;
};

/**
 * Sépare le bloc « Résumé » du corps de la leçon.
 * La page le rend dans un encadré « À retenir » commun à toutes les leçons.
 * Les sections qui suivent le résumé restent dans le corps, après l’encadré.
 */
export function splitLessonSummary(
  source: string | null | undefined,
): LessonSummary {
  const text = (source ?? '').replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  let index = -1;

  for (let i = lines.length - 1; i >= 0; i -= 1) {
    if (/^\s*##\s+.*(résumé|retenir)/i.test(lines[i])) {
      index = i;
      break;
    }
  }

  if (index === -1) {
    return { body: text, summary: null, summaryTitle: null, after: '' };
  }

  let end = lines.length;
  for (let i = index + 1; i < lines.length; i += 1) {
    if (/^\s*##\s+/.test(lines[i])) {
      end = i;
      break;
    }
  }

  return {
    body: lines.slice(0, index).join('\n'),
    summary: lines.slice(index + 1, end).join('\n').trim() || null,
    summaryTitle: lines[index].replace(/^\s*##\s+/, '').trim(),
    after: lines.slice(end).join('\n').trim(),
  };
}

/**
 * Rendu Markdown minimal, sans dépendance et sans `dangerouslySetInnerHTML`.
 * Couvre : titres (#, ##, ###), gras, italique, code, liens http(s), listes,
 * citations, blocs de code, séparateurs et retours à la ligne simples.
 */
export function renderMarkdown(source: string | null | undefined): ReactNode {
  const lines = (source ?? '').replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  const anchorCounts = new Map<string, number>();
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    const key = `b${blocks.length}`;

    if (line.trim().startsWith('```')) {
      const buffer: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buffer.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(<CodeBlock key={key} code={buffer.join('\n')} />);
      continue;
    }

    const heading = line.match(/^\s*(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const rawText = heading[2].trim();
      const text = inline(rawText, key);
      if (level <= 2) {
        const base = headingId(rawText.replace(/\*\*/g, '').replace(/`/g, ''));
        const count = (anchorCounts.get(base) ?? 0) + 1;
        anchorCounts.set(base, count);
        blocks.push(
          <h2 key={key} id={count > 1 ? `${base}-${count}` : base}>
            {text}
          </h2>,
        );
      } else blocks.push(<h3 key={key}>{text}</h3>);
      i += 1;
      continue;
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push(<hr key={key} />);
      i += 1;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i += 1;
        // Lignes de continuation indentées : elles appartiennent au même item.
        while (
          i < lines.length &&
          lines[i].trim() &&
          /^\s+/.test(lines[i]) &&
          !isBlockStart(lines[i])
        ) {
          items[items.length - 1] += ` ${lines[i].trim()}`;
          i += 1;
        }
      }
      blocks.push(
        <ul key={key}>
          {items.map((item, index) => (
            <li key={`${key}-${index}`}>{inline(item, `${key}-${index}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '').trim());
        i += 1;
        while (
          i < lines.length &&
          lines[i].trim() &&
          /^\s+/.test(lines[i]) &&
          !isBlockStart(lines[i])
        ) {
          items[items.length - 1] += ` ${lines[i].trim()}`;
          i += 1;
        }
      }
      blocks.push(
        <ol key={key}>
          {items.map((item, index) => (
            <li key={`${key}-${index}`}>{inline(item, `${key}-${index}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const quoted: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoted.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote key={key}>
          {paragraph(quoted, `${key}-q`)}
        </blockquote>,
      );
      continue;
    }

    // Tableau GFM : en-tête, ligne de séparation, puis lignes de données.
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      const aligns = splitTableRow(lines[i + 1]).map(tableAlign);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div
          className="nl-table"
          role="region"
          aria-label={`Tableau : ${headers.join(', ')}`}
          tabIndex={0}
          key={key}
        >
          <table>
            <thead>
              <tr>
                {headers.map((header, index) => (
                  <th
                    key={`${key}-h${index}`}
                    scope="col"
                    data-align={aligns[index] ?? 'left'}
                  >
                    {inline(header, `${key}-h${index}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={`${key}-r${rowIndex}`}>
                  {headers.map((_, cellIndex) => (
                    <td
                      key={`${key}-r${rowIndex}-c${cellIndex}`}
                      data-align={aligns[cellIndex] ?? 'left'}
                    >
                      {inline(
                        row[cellIndex] ?? '',
                        `${key}-r${rowIndex}-c${cellIndex}`,
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    const buffer = [line.trim()];
    i += 1;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      buffer.push(lines[i].trim());
      i += 1;
    }
    blocks.push(paragraph(buffer, key));
  }

  return <>{blocks}</>;
}
