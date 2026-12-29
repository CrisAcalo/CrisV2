import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Project } from '../../../domain/entities';
import { isProjectOnHome, isProjectPublic, resolveProjectStatus } from '../../utils/projectStatus';
import { ProjectGridCard, ProjectPrimaryCard } from './ProjectCard';
import styles from './ProjectsSection.module.css';

export function ProjectsSection({ projects }: { projects: Project[] }) {
  const publicProjects = projects.filter(isProjectPublic);
  if (!publicProjects.length) return null;

  const homeEligible = publicProjects.filter(isProjectOnHome);
  const homeProjects = homeEligible.length > 0 ? homeEligible : publicProjects.slice(0, 4);

  const primaryProject = homeProjects.find((project) => resolveProjectStatus(project) === 'PRIMARY');
  const featuredProjects = homeProjects.filter((project) => project.id !== primaryProject?.id);
  const extraCatalogCount = Math.max(0, publicProjects.length - homeProjects.length);

  return (
    <section id="proyectos" className="portfolio-section" aria-labelledby="projects-title" tabIndex={-1}>
      <div className="portfolio-shell portfolio-section-inner">
        <div className={styles.headerRow}>
          <div className={styles.headerCopy}>
            <h2 id="projects-title" className={`portfolio-heading ${styles.heading}`}>Proyectos</h2>
            <p className={styles.subtitle}>
              Selección principal y proyectos destacados del portafolio.
            </p>
          </div>
          <Link href="/proyectos" className={`portfolio-link ${styles.headerLink}`}>
            Ver todos ({publicProjects.length}) <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className={styles.stack}>
          {primaryProject && <ProjectPrimaryCard project={primaryProject} />}

          {featuredProjects.length > 0 && (
            <div className={styles.grid} data-testid="featured-projects-grid">
              {featuredProjects.map((project) => (
                <ProjectGridCard key={project.id} project={project} />
              ))}
            </div>
          )}

          <div className={styles.catalogBanner}>
            <p className={styles.catalogBannerText}>
              {extraCatalogCount > 0 ? (
                <>
                  Mostrando <strong>{homeProjects.length}</strong> proyectos destacados de{' '}
                  <strong>{publicProjects.length}</strong> publicados. Explora los{' '}
                  <strong>{extraCatalogCount}</strong> adicionales en el catálogo completo.
                </>
              ) : (
                <>
                  Explora los <strong>{publicProjects.length}</strong> proyectos publicados en la vista completa de proyectos.
                </>
              )}
            </p>
            <Link href="/proyectos" className="portfolio-button">
              Ver todos los proyectos <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
