import Link from 'next/link';
import { ArrowUpRight, ShieldCheck, Star } from 'lucide-react';
import type { Project } from '../../../domain/entities';
import { projectPath } from '../../utils/projectPath';
import { canOptimizeProjectImage } from '../../utils/projectImageOptimization';
import { collectProjectImages } from '../../utils/publicHttpUrl';
import { hasSimulatedSensitiveData, SIMULATED_DATA_DISCLAIMER_SHORT } from '../../utils/projectMediaHints';
import { resolveProjectStatus } from '../../utils/projectStatus';
import { ProjectPreview } from './ProjectPreview';
import { ProjectLinks } from './ProjectContent';
import { TechnologyIcon } from './TechnologyIcon';
import styles from './ProjectCard.module.css';

function CompactTechList({ skills, limit }: { skills?: Project['skills']; limit: number }) {
  if (!skills?.length) return null;
  const shown = skills.slice(0, limit);
  const rest = skills.length - shown.length;

  return (
    <ul className={styles.techList} aria-label="Tecnologías">
      {shown.map((skill) => (
        <li key={skill.id} className={styles.techChip}>
          <TechnologyIcon name={skill.name} size={14} />
          <span>{skill.name}</span>
        </li>
      ))}
      {rest > 0 && (
        <li className={`${styles.techChip} ${styles.techOverflow}`} title={skills.slice(limit).map((s) => s.name).join(', ')}>
          +{rest}
        </li>
      )}
    </ul>
  );
}

export function ProjectPrimaryCard({ project }: { project: Project }) {
  const images = collectProjectImages(project.imageUrl, project.galleryUrls, project.hiddenGalleryUrls);
  const imageUrl = images[0] ?? null;
  const hasCaseStudy = Boolean(project.hasCaseStudy || project.caseStudy);

  return (
    <article
      id={`proyecto-${project.id}`}
      className={styles.primaryCard}
      tabIndex={-1}
      data-project-featured="true"
      data-project-status="PRIMARY"
    >
      <div className={styles.primaryBody}>
        <div className={styles.primaryTop}>
          <span className={styles.primaryBadge}>
            <Star size={13} aria-hidden="true" />
            Proyecto principal
          </span>
          <h3 className={styles.primaryTitle}>
            <Link href={projectPath(project.id)} prefetch={false} className={styles.titleLink}>
              {project.title}
            </Link>
          </h3>
        </div>

        {project.description?.trim() && (
          <p className={styles.primaryDesc}>{project.description}</p>
        )}

        <CompactTechList skills={project.skills} limit={6} />

        {hasSimulatedSensitiveData(images) && (
          <p className={styles.privacyNote} role="note" data-testid="simulated-data-disclaimer">
            <ShieldCheck size={14} className={styles.privacyIcon} aria-hidden="true" />
            <span>{SIMULATED_DATA_DISCLAIMER_SHORT}</span>
          </p>
        )}

        <div className={styles.primaryFooter}>
          <Link
            href={projectPath(project.id)}
            prefetch={false}
            className="portfolio-button"
            aria-label={`${hasCaseStudy ? 'Ver caso de estudio' : 'Ver proyecto'}: ${project.title}`}
          >
            {hasCaseStudy ? 'Ver caso de estudio' : 'Ver proyecto'}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <ProjectLinks project={project} />
        </div>
      </div>

      {imageUrl && (
        <div className={styles.primaryMedia}>
          <ProjectPreview
            key={imageUrl}
            src={imageUrl}
            gallery={images}
            title={project.title}
            optimized={canOptimizeProjectImage(imageUrl)}
            sizes="(min-width: 1200px) 40rem, (min-width: 900px) 52vw, 94vw"
          />
        </div>
      )}
    </article>
  );
}

export function ProjectGridCard({
  project,
  showStatusBadge = false,
}: {
  project: Project;
  showStatusBadge?: boolean;
}) {
  const images = collectProjectImages(project.imageUrl, project.galleryUrls, project.hiddenGalleryUrls);
  const imageUrl = images[0] ?? null;
  const status = resolveProjectStatus(project);

  return (
    <article
      id={`proyecto-${project.id}`}
      className={styles.gridCard}
      tabIndex={-1}
      data-project-status={status}
    >
      {imageUrl && (
        <div className={styles.gridMedia}>
          <ProjectPreview
            key={imageUrl}
            src={imageUrl}
            gallery={images}
            title={project.title}
            variant="card"
            optimized={canOptimizeProjectImage(imageUrl)}
            sizes="(min-width: 1100px) 23rem, (min-width: 640px) 46vw, 92vw"
          />
        </div>
      )}

      <div className={styles.gridBody}>
        {showStatusBadge && status === 'FEATURED' && (
          <span className={styles.featuredBadge}>Destacado</span>
        )}

        <h3 className={styles.gridTitle}>
          <Link href={projectPath(project.id)} prefetch={false} className={styles.titleLink}>
            {project.title}
          </Link>
        </h3>

        {project.description?.trim() && (
          <p className={styles.gridDesc}>{project.description}</p>
        )}

        <CompactTechList skills={project.skills} limit={4} />

        {hasSimulatedSensitiveData(images) && (
          <p className={styles.privacyNoteCompact} role="note" data-testid="simulated-data-disclaimer">
            <ShieldCheck size={13} className={styles.privacyIcon} aria-hidden="true" />
            <span>Datos ficticios de simulación</span>
          </p>
        )}

        <div className={styles.gridFooter}>
          <Link
            href={projectPath(project.id)}
            prefetch={false}
            className={`portfolio-link ${styles.cardAction}`}
            aria-label={`Ver proyecto: ${project.title}`}
          >
            Ver proyecto <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <div className={styles.cardLinks}>
            <ProjectLinks project={project} />
          </div>
        </div>
      </div>
    </article>
  );
}
