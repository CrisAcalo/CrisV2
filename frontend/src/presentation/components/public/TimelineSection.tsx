import Link from 'next/link';
import { projectPath } from '../../utils/projectPath';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import type { Education, Experience, SkillRef } from '../../../domain/entities';
import { formatFriendlyDate } from '../../utils/dateUtils';
import { TechnologyIcon } from './TechnologyIcon';
import { TimelineScroll } from './TimelineScroll';
import styles from './TimelineScroll.module.css';

type TimelineEntry = {
  id: string;
  title: string;
  organization: string;
  startDate: string;
  endDate?: string | null;
  description?: string | null;
  skills?: SkillRef[];
  projects?: Experience['projects'];
  anchorId?: string;
};

const sentenceSegmenter = new Intl.Segmenter('es', { granularity: 'sentence' });
const excerptLimit = 280;

const bullet = /^[ \t]*-[ \t]+(?=\S)/m;

function DescriptionText({ text }: { text: string }) {
  const blocks: { kind: 'list' | 'paragraph'; lines: string[] }[] = [];
  for (const line of text.split(/\r?\n/)) {
    const last = blocks.at(-1);
    if (bullet.test(line)) {
      const item = line.replace(bullet, '');
      if (last?.kind === 'list') last.lines.push(item);
      else blocks.push({ kind: 'list', lines: [item] });
    } else if (last?.kind === 'list' && line.trim()) {
      last.lines[last.lines.length - 1] += '\n' + line.trim();
    } else if (last?.kind === 'paragraph') {
      last.lines.push(line);
    } else {
      blocks.push({ kind: 'paragraph', lines: [line] });
    }
  }
  return blocks.map(({ kind, lines }, index) => kind === 'list'
    ? <ul key={index} role="list" className={styles.bullets}>{lines.map((item, i) => <li key={i}>{item}</li>)}</ul>
    : lines.join('\n').trim() && <p key={index}>{lines.join('\n').trim()}</p>);
}

function splitDescription(text: string) {
  if (text.length <= 320) return { excerpt: text, remainder: '' };

  // Keep the introduction and first bullet together. Only fold between complete items.
  const items = [...text.matchAll(new RegExp(bullet.source, 'gm'))];
  if (items.length) {
    const boundary = items.slice(1).findLast(item => item.index <= excerptLimit) ?? items[1];
    if (!boundary) return { excerpt: text, remainder: '' };
    return { excerpt: text.slice(0, boundary.index).trimEnd(), remainder: text.slice(boundary.index), list: true };
  }
  const preview = text.slice(0, excerptLimit);
  let naturalEnd = preview.lastIndexOf('\n');
  for (const { index, segment } of sentenceSegmenter.segment(text)) {
    const end = index + segment.trimEnd().length;
    if (end > excerptLimit) break;
    naturalEnd = Math.max(naturalEnd, end);
  }

  const wordEnd = preview.match(/\s+\S*$/u)?.index ?? 0;
  let cutoff = /[\uD800-\uDBFF]$/u.test(preview) ? excerptLimit - 1 : excerptLimit;
  if (naturalEnd >= 90 && !preview.slice(0, naturalEnd).trimEnd().endsWith(':')) cutoff = naturalEnd;
  else if (wordEnd >= 200) cutoff = wordEnd;

  return { excerpt: text.slice(0, cutoff).trimEnd(), remainder: text.slice(cutoff).trimStart() };
}

function TimelineDescription({ description, title }: { description: string; title: string }) {
  const { excerpt, remainder, list } = splitDescription(description);

  return (
    <div className={styles.entryBody}>
      <div className={styles.entryCopy}>
        {list || !remainder ? <DescriptionText text={excerpt} /> : excerpt}
        {remainder && !list && !/[.!?…]$/u.test(excerpt) && <span className={styles.entryEllipsis} aria-hidden="true">…</span>}
      </div>
      {remainder && (
        <details className={styles.entryDisclosure}>
          <summary>
            <span className={styles.readMore}>Leer más</span>
            <span className={styles.readLess}>Leer menos</span>
            <span className="sr-only"> sobre {title}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className={styles.entryRemainder}><DescriptionText text={remainder} /></div>
        </details>
      )}
    </div>
  );
}

function TimelineGroup({ title, entries, separated }: { title: string; entries: TimelineEntry[]; separated: boolean }) {
  return (
    <div className={`portfolio-timeline-group ${styles.group}`} data-timeline-divider={separated || undefined}>
      <h3 className={styles.groupTitle}>{title}</h3>
      <ul className="portfolio-entries">
        {entries.map((entry) => {
          const description = entry.description?.trim();
          return (
            <li
              className={`portfolio-timeline-entry ${styles.entry}`}
              key={entry.id}
              id={entry.anchorId}
              tabIndex={entry.anchorId ? -1 : undefined}
              data-timeline-entry
            >
              <span className={styles.marker} aria-hidden="true" data-timeline-marker />
              <header className={styles.entryHeader} id={entry.projects?.length ? `experiencia-${entry.id}` : undefined}
                tabIndex={entry.projects?.length ? -1 : undefined}>
                <div className={styles.entryIdentity}>
                  <h4 className={styles.entryTitle}>{entry.title}</h4>
                  <p className="portfolio-organization">{entry.organization}</p>
                </div>
                <p className={`portfolio-date ${styles.date}`}>
                  {formatFriendlyDate(entry.startDate, 'UTC')} – {formatFriendlyDate(entry.endDate, 'UTC')}
                </p>
              </header>
              {description && <TimelineDescription description={description} title={entry.title} />}
              {!!entry.projects?.length && (
                <ul aria-label="Proyectos de esta etapa">
                  {entry.projects.map(project => (
                    <li key={project.id}>
                      <Link className="portfolio-link" href={projectPath(project.id)}>
                        <ArrowUpRight size={16} aria-hidden="true" />
                        <span><span className="sr-only">Ver proyecto </span>{project.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {!!entry.skills?.length && (
                <ul className={`portfolio-tech-list ${styles.entrySkills}`} aria-label="Tecnologías">
                  {entry.skills.map((skill) => (
                    <li key={skill.id}><TechnologyIcon name={skill.name} size={16} />{skill.name}</li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function TimelineSection({ experiences, educations }: { experiences: Experience[]; educations: Education[] }) {
  const groups = [
    {
      id: 'experiencia',
      title: 'Experiencia',
      entries: experiences.map((entry) => ({ ...entry, title: entry.role, organization: entry.company })),
    },
    {
      id: 'educacion',
      title: 'Educación',
      entries: educations.map((entry) => ({ ...entry, title: entry.degree, organization: entry.institution })),
    },
  ].filter((group) => group.entries.length > 0);

  if (!groups.length) return null;

  const indexedGroups = groups.map(({ id, title, entries }) => {
    const years = new Map<string, string>();
    const indexedEntries = entries.map((entry) => {
      const startYear = new Date(entry.startDate).getUTCFullYear();
      const year = Number.isFinite(startYear) ? String(startYear) : null;
      const target = year ? `trayectoria-${id}-${year}` : undefined;
      const anchorId = year && !years.has(year) ? target : undefined;
      if (year && anchorId) years.set(year, anchorId);
      return { ...entry, year, target, anchorId };
    });
    return { title, entries: indexedEntries, years: Array.from(years, ([year, anchor]) => ({ year, anchor })) };
  });
  const periods = indexedGroups.flatMap(({ title, entries }) => entries.map(({ year, target }) => ({ group: title, year, target })));
  const yearGroups = indexedGroups.filter(({ years }) => years.length).map(({ title, years }) => ({ title, years }));

  return (
    <section id="experiencia" className="portfolio-section" aria-labelledby="timeline-title" tabIndex={-1}>
      <div className="portfolio-shell portfolio-section-inner">
        <h2 id="timeline-title" className="portfolio-heading">Trayectoria</h2>
        <TimelineScroll periods={periods} yearGroups={yearGroups}>
          {indexedGroups.map(({ title, entries }, index) => (
            <TimelineGroup key={title} title={title} entries={entries} separated={index > 0} />
          ))}
        </TimelineScroll>
      </div>
    </section>
  );
}
