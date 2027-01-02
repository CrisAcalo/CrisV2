import { useState } from 'react';
import type { Experience } from '../../../domain/entities';
import { useProjects } from '../../hooks/useProjects';
import { PROJECT_STATUS_META, resolveProjectStatus } from '../../utils/projectStatus';
import { AdminInput } from './AdminFormFields';
import styles from './AdminDialog.module.css';

type Link = { projectId: string; note: string };

export function ExperienceProjects({ value, onChange, existing, disabled }: {
  value: Link[];
  onChange: (links: Link[]) => void;
  existing?: Experience['projects'];
  disabled: boolean;
}) {
  const projects = useProjects();
  const [search, setSearch] = useState('');
  const active = projects.data?.data ?? [];
  const query = search.trim().toLocaleLowerCase('es');
  const matches = active.filter(p => p.title.toLocaleLowerCase('es').includes(query)
    && !value.some(link => link.projectId === p.id));

  return (
    <fieldset className={styles.selector} disabled={disabled}>
      <legend className={styles.selectorLabel}>Proyectos de esta etapa ({value.length})</legend>
      <p className={styles.hint}>En el portafolio solo se verán las fichas publicadas. El aporte se verá en la ficha del proyecto.</p>
      {value.map(link => {
        const project = active.find(p => p.id === link.projectId) ?? existing?.find(p => p.id === link.projectId);
        const title = project?.title ?? 'Proyecto no disponible';
        const state = project?.deletedAt ? 'Papelera' : project?.status && PROJECT_STATUS_META[project.status].label;
        return (
          <div className={styles.field} key={link.projectId}>
            <label className={styles.check}>
              <input type="checkbox" checked onChange={() => onChange(value.filter(item => item !== link))} />
              <span>{title} {state && <span className={styles.hint}>· {state}</span>}</span>
            </label>
            <AdminInput label="Aporte en esta etapa (opcional)" aria-label={`Aporte en ${title}`} maxLength={240}
              value={link.note} onChange={event => onChange(value.map(item =>
                item === link ? { ...link, note: event.target.value } : item))} />
          </div>
        );
      })}
      {projects.isPending ? <p role="status" className={styles.hint}>Cargando proyectos…</p>
        : projects.isError ? (
          <div className={styles.field}>
            <p role="alert" className={styles.error}>No se pudo cargar el catálogo. Se mantienen las selecciones.</p>
            <button type="button" className={styles.action} onClick={() => void projects.refetch()}>Reintentar</button>
          </div>
        ) : (
          <>
            <AdminInput label="Buscar proyectos" type="search" value={search}
              onChange={event => setSearch(event.target.value)}
              onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
            <div className={styles.projectOptions}>
              {matches.map(p => (
                <label className={styles.check} key={p.id}>
                  <input type="checkbox" checked={false} onChange={() => {
                    onChange([...value, { projectId: p.id, note: '' }]);
                    setSearch('');
                  }} />
                  <span>{p.title} <span className={styles.hint}>· {PROJECT_STATUS_META[resolveProjectStatus(p)].label}</span></span>
                </label>
              ))}
              {!matches.length && <p className={styles.hint}>{query ? 'Sin coincidencias.' : 'No hay más proyectos disponibles.'}</p>}
            </div>
          </>
        )}
    </fieldset>
  );
}
