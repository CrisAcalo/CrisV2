import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getPublicProjects } from '../../../infrastructure/api/publicApi';
import { PublicNavbar } from '../../../presentation/components/common/PublicNavbar';
import { ProjectGridCard, ProjectPrimaryCard } from '../../../presentation/components/public/ProjectCard';
import { isProjectPublic, resolveProjectStatus } from '../../../presentation/utils/projectStatus';
import styles from './ProjectsCatalog.module.css';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Proyectos | Cristian Acalo',
  description: 'Catálogo completo de proyectos empresariales, open-source y de laboratorio desarrollados por Cristian Acalo.',
  alternates: { canonical: '/proyectos' },
  openGraph: {
    title: 'Proyectos | Cristian Acalo',
    description: 'Catálogo completo de proyectos empresariales, open-source y de laboratorio desarrollados por Cristian Acalo.',
    url: '/proyectos',
    siteName: 'Cristian Acalo Portfolio',
    locale: 'es_EC',
    type: 'website',
    images: ['/og-image.svg'],
  },
};

const navSections = [
  { id: 'proyectos', label: 'Proyectos', href: '/proyectos', active: true },
  { id: 'experiencia', label: 'Trayectoria', href: '/#experiencia' },
  { id: 'skills', label: 'Tecnologías', href: '/#skills' },
  { id: 'contacto', label: 'Contacto', href: '/#contacto' },
];

export default async function ProjectsCatalogPage() {
  const projects = await getPublicProjects();
  const publicProjects = projects.filter(isProjectPublic);
  const primaryProject = publicProjects.find((project) => resolveProjectStatus(project) === 'PRIMARY');
  const otherProjects = publicProjects.filter((project) => project.id !== primaryProject?.id);

  return (
    <>
      <PublicNavbar sections={navSections} homeLinks />
      <main id="portfolio-content" className="portfolio-main" tabIndex={-1}>
        <section className={`portfolio-shell ${styles.page}`} aria-labelledby="catalog-title">
          <Link href="/#proyectos" className={`portfolio-link ${styles.back}`}>
            <ArrowLeft size={18} aria-hidden="true" /> Volver al portafolio
          </Link>

          <header className={styles.header}>
            <h1 id="catalog-title" className={`portfolio-heading ${styles.title}`}>Proyectos</h1>
            <p className={styles.subtitle}>
              {publicProjects.length} {publicProjects.length === 1 ? 'proyecto publicado' : 'proyectos publicados'} — selección principal, destacados y catálogo completo.
            </p>
          </header>

          {publicProjects.length > 0 ? (
            <div className={styles.content}>
              {primaryProject && <ProjectPrimaryCard project={primaryProject} />}

              {otherProjects.length > 0 && (
                <div className={styles.grid} data-testid="catalog-projects-grid">
                  {otherProjects.map((project) => (
                    <ProjectGridCard key={project.id} project={project} showStatusBadge />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className={styles.empty}>Aún no hay proyectos publicados disponibles.</p>
          )}
        </section>
      </main>
    </>
  );
}
