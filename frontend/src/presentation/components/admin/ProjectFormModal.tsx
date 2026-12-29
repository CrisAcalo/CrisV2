'use client';

import { useEffect, useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Star, Trash2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { SkillSelector } from '../common/SkillSelector';
import { useCreateProject, useUpdateProject } from '../../hooks/useProjects';
import { useSkills } from '../../hooks/useSkills';
import type { Project, ProjectCaseStudy } from '../../../domain/entities';
import { publicImageUrl } from '../../utils/publicHttpUrl';
import { AdminFormActions, AdminInput, AdminTextarea } from './AdminFormFields';
import { httpUrlField, projectImageUrlField, showFormError } from './adminFormValidation';
import styles from './AdminDialog.module.css';

const caseStudyFields = [
  { key: 'problem', label: 'Problema' },
  { key: 'contribution', label: 'Mi aporte' },
  { key: 'decision', label: 'Decisión técnica' },
  { key: 'outcome', label: 'Resultado' },
] as const;
const caseStudyText = z.string().trim().max(1500, 'Usa un máximo de 1500 caracteres');
const MAX_GALLERY_ITEMS = 30;

const schema = z.object({
  title: z.string().trim().min(1, 'Escribe el título del proyecto'),
  description: z.string().trim(),
  imageUrl: projectImageUrlField,
  galleryUrls: z.array(projectImageUrlField).max(MAX_GALLERY_ITEMS, `Máximo ${MAX_GALLERY_ITEMS} capturas en la galería`),
  hiddenGalleryUrls: z.array(projectImageUrlField).max(MAX_GALLERY_ITEMS, `Máximo ${MAX_GALLERY_ITEMS} capturas ocultas`),
  liveUrl: httpUrlField,
  repoUrl: httpUrlField,
  skillIds: z.array(z.string()),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
  caseStudy: z.object({ problem: caseStudyText, contribution: caseStudyText, decision: caseStudyText, outcome: caseStudyText }),
});

type Values = z.infer<typeof schema>;
const defaults: Values = {
  title: '', description: '', imageUrl: '', galleryUrls: [], hiddenGalleryUrls: [], liveUrl: '', repoUrl: '', skillIds: [], isPublished: false, isFeatured: false,
  caseStudy: { problem: '', contribution: '', decision: '', outcome: '' },
};

export function ProjectFormModal({ isOpen, onClose, projectToEdit }: {
  isOpen: boolean;
  onClose: () => void;
  projectToEdit?: Project | null;
}) {
  const create = useCreateProject();
  const update = useUpdateProject();
  const skills = useSkills();
  const [creatingSkill, setCreatingSkill] = useState(false);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const featureHint = useId();
  const galleryInputId = useId();
  const { register, handleSubmit, control, reset, setError, setValue, formState: { dirtyFields, errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });
  const isPublished = useWatch({ control, name: 'isPublished' });
  const currentImageUrl = useWatch({ control, name: 'imageUrl' });
  const hiddenGalleryUrls = useWatch({ control, name: 'hiddenGalleryUrls' }) ?? [];
  const busy = isSubmitting || creatingSkill;

  useEffect(() => {
    if (!isOpen) return;
    reset(projectToEdit ? {
      title: projectToEdit.title,
      description: projectToEdit.description ?? '',
      imageUrl: projectToEdit.imageUrl ?? '',
      galleryUrls: projectToEdit.galleryUrls ?? [],
      hiddenGalleryUrls: projectToEdit.hiddenGalleryUrls ?? [],
      liveUrl: projectToEdit.liveUrl ?? '',
      repoUrl: projectToEdit.repoUrl ?? '',
      skillIds: projectToEdit.skills?.map((skill) => skill.id) ?? [],
      isPublished: projectToEdit.isPublished,
      isFeatured: projectToEdit.isFeatured ?? false,
      caseStudy: { ...defaults.caseStudy, ...projectToEdit.caseStudy },
    } : defaults);
  }, [isOpen, projectToEdit, reset]);

  function handleClose() {
    setNewGalleryUrl('');
    setGalleryError(null);
    onClose();
  }

  function toggleHiddenUrl(url: string) {
    const exists = hiddenGalleryUrls.includes(url);
    const next = exists
      ? hiddenGalleryUrls.filter((item) => item !== url)
      : [...hiddenGalleryUrls, url];
    setValue('hiddenGalleryUrls', next, { shouldDirty: true });
  }

  function setAsCover(url: string) {
    setValue('imageUrl', url, { shouldDirty: true, shouldValidate: true });
    if (hiddenGalleryUrls.includes(url)) {
      setValue('hiddenGalleryUrls', hiddenGalleryUrls.filter((item) => item !== url), { shouldDirty: true });
    }
  }

  async function submit(data: Values) {
    const caseStudy: ProjectCaseStudy = {};
    for (const { key } of caseStudyFields) {
      if (data.caseStudy[key]) caseStudy[key] = data.caseStudy[key];
    }
    const cleanGallery = [...new Set(data.galleryUrls.map((url) => url.trim()).filter(Boolean))];
    const allowedSet = new Set([data.imageUrl.trim(), ...cleanGallery].filter(Boolean));
    const cleanHidden = [...new Set(data.hiddenGalleryUrls.map((url) => url.trim()).filter((url) => allowedSet.has(url)))];

    const payload = {
      ...data,
      imageUrl: data.imageUrl || null,
      galleryUrls: cleanGallery,
      hiddenGalleryUrls: cleanHidden,
      repoUrl: data.repoUrl || null,
      liveUrl: data.liveUrl || null,
      // Saving an unrelated edit must not reclaim the spotlight from another project.
      isFeatured: !projectToEdit || dirtyFields.isFeatured ? data.isPublished && data.isFeatured : undefined,
      caseStudy: Object.keys(caseStudy).length ? caseStudy : null,
    };
    try {
      if (projectToEdit) {
        await update.mutateAsync({ id: projectToEdit.id, data: payload });
      } else {
        await create.mutateAsync(payload);
      }
      toast.success(projectToEdit ? 'Proyecto actualizado' : 'Proyecto creado');
      handleClose();
    } catch (error) {
      showFormError(error, schema.shape, setError, 'No se pudo guardar el proyecto.');
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} busy={busy} title={projectToEdit ? 'Editar proyecto' : 'Nuevo proyecto'} size="xl">
      <form noValidate className={styles.form} onSubmit={handleSubmit(submit)}>
        <fieldset className={`${styles.fieldset} ${styles.fields}`} disabled={isSubmitting}>
          <div className={styles.fieldset}>
            <AdminInput label="Título" required autofocus {...register('title')} error={errors.title?.message} />
            <AdminTextarea label="Descripción" rows={4} {...register('description')} error={errors.description?.message} />
            <label className={styles.check}><input type="checkbox" {...register('isPublished')} /> Publicar proyecto</label>
            <div className={styles.field}>
              <Controller
                control={control}
                name="isFeatured"
                render={({ field }) => (
                  <label className={styles.check}>
                    <input
                      type="checkbox"
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      checked={isPublished && field.value}
                      onChange={field.onChange}
                      disabled={!isPublished}
                      aria-describedby={featureHint}
                    />
                    Destacar en el portafolio
                  </label>
                )}
              />
              <p id={featureHint} className={styles.hint}>
                {isPublished ? 'Aparecerá primero y reemplazará al destacado anterior.' : 'Publica el proyecto para poder destacarlo.'}
              </p>
            </div>
          </div>
          <div className={styles.fieldset}>
            <AdminInput
              label="Imagen principal"
              type="text"
              placeholder="/projects/mi-proyecto/01-portada.webp o https://..."
              hint="Usa https:// o una ruta estática /projects/<slug>/<archivo>.webp"
              {...register('imageUrl')}
              error={errors.imageUrl?.message}
            />
            <AdminInput label="URL de la demo" type="url" {...register('liveUrl')} error={errors.liveUrl?.message} />
            <AdminInput label="URL del repositorio" type="url" {...register('repoUrl')} error={errors.repoUrl?.message} />
          </div>
        </fieldset>

        <Controller
          name="galleryUrls"
          control={control}
          render={({ field, fieldState }) => {
            const urls = field.value ?? [];
            const hiddenSet = new Set(hiddenGalleryUrls);
            const hiddenCount = urls.filter((url) => hiddenSet.has(url)).length;
            const visibleCount = urls.length - hiddenCount;

            const addUrl = () => {
              const candidate = publicImageUrl(newGalleryUrl);
              if (!candidate) {
                setGalleryError('Ingresa una URL https://, http:// o /projects/<slug>/<archivo>.webp');
                return;
              }
              if (urls.includes(candidate)) {
                setGalleryError('Esa captura ya está en la galería.');
                return;
              }
              if (urls.length >= MAX_GALLERY_ITEMS) {
                setGalleryError(`Máximo ${MAX_GALLERY_ITEMS} capturas permitidas.`);
                return;
              }
              field.onChange([...urls, candidate]);
              setNewGalleryUrl('');
              setGalleryError(null);
            };
            const moveUrl = (index: number, delta: -1 | 1) => {
              const target = index + delta;
              if (target < 0 || target >= urls.length) return;
              const next = [...urls];
              [next[index], next[target]] = [next[target], next[index]];
              field.onChange(next);
            };
            const removeUrl = (index: number) => {
              const removed = urls[index];
              field.onChange(urls.filter((_, idx) => idx !== index));
              if (removed && hiddenSet.has(removed)) {
                setValue('hiddenGalleryUrls', hiddenGalleryUrls.filter((item) => item !== removed), { shouldDirty: true });
              }
            };

            return (
              <details className={styles.disclosure} open={urls.length > 0 || Boolean(fieldState.error) ? true : undefined}>
                <summary>
                  Galería de capturas{' '}
                  <span className={styles.hint}>
                    ({visibleCount} visibles{hiddenCount > 0 ? ` · ${hiddenCount} ocultas` : ''} / {MAX_GALLERY_ITEMS})
                  </span>
                </summary>
                <div className={styles.galleryEditor}>
                  <div className={styles.galleryInputRow}>
                    <input
                      id={galleryInputId}
                      type="text"
                      className={styles.control}
                      value={newGalleryUrl}
                      onChange={(event) => {
                        setNewGalleryUrl(event.target.value);
                        if (galleryError) setGalleryError(null);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          addUrl();
                        }
                      }}
                      placeholder="/projects/mi-proyecto/02-vista.webp o https://..."
                      aria-label="Nueva URL de captura"
                      disabled={isSubmitting || urls.length >= MAX_GALLERY_ITEMS}
                    />
                    <button
                      type="button"
                      className={`${styles.action} ${styles.secondary}`}
                      onClick={addUrl}
                      disabled={isSubmitting || urls.length >= MAX_GALLERY_ITEMS}
                    >
                      <Plus size={16} aria-hidden="true" /> Agregar
                    </button>
                  </div>
                  {(galleryError || fieldState.error?.message) && (
                    <p className={styles.error} role="alert">{galleryError ?? fieldState.error?.message}</p>
                  )}
                  {urls.length > 0 ? (
                    <ul className={styles.galleryList} aria-label="Capturas configuradas">
                      {urls.map((url, index) => {
                        const isHidden = hiddenSet.has(url);
                        const isCover = currentImageUrl?.trim() === url;
                        return (
                          <li key={url} className={`${styles.galleryItem} ${isHidden ? styles.galleryItemHidden : ''}`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt={`Captura ${index + 1}`} className={styles.galleryThumb} loading="lazy" />
                            <div className={styles.galleryMeta}>
                              <span className={styles.galleryUrl} title={url}>{url}</span>
                              <div className={styles.galleryBadges}>
                                {isCover && <span className={styles.galleryBadgeCover}>Portada</span>}
                                {isHidden && <span className={styles.galleryBadgeHidden}>Oculta en portafolio</span>}
                              </div>
                            </div>
                            <div className={styles.galleryItemActions}>
                              <button
                                type="button"
                                className={`${styles.iconBtn} ${!isHidden ? styles.iconBtnVisible : styles.iconBtnMuted}`}
                                onClick={() => toggleHiddenUrl(url)}
                                disabled={isSubmitting}
                                aria-pressed={!isHidden}
                                aria-label={isHidden ? `Mostrar captura ${index + 1} en portafolio` : `Ocultar captura ${index + 1} del portafolio`}
                                title={isHidden ? 'Mostrar en el portafolio público' : 'Ocultar del portafolio público'}
                              >
                                {isHidden ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                              </button>
                              <button
                                type="button"
                                className={`${styles.iconBtn} ${isCover ? styles.iconBtnCover : ''}`}
                                onClick={() => setAsCover(url)}
                                disabled={isSubmitting || isCover}
                                aria-label={`Usar captura ${index + 1} como portada`}
                                title={isCover ? 'Imagen principal actual' : 'Usar como imagen principal'}
                              >
                                <Star size={15} aria-hidden="true" />
                              </button>
                              <button type="button" className={styles.iconBtn} onClick={() => moveUrl(index, -1)} disabled={isSubmitting || index === 0} aria-label={`Subir captura ${index + 1}`}>
                                <ArrowUp size={15} aria-hidden="true" />
                              </button>
                              <button type="button" className={styles.iconBtn} onClick={() => moveUrl(index, 1)} disabled={isSubmitting || index === urls.length - 1} aria-label={`Bajar captura ${index + 1}`}>
                                <ArrowDown size={15} aria-hidden="true" />
                              </button>
                              <button type="button" className={`${styles.iconBtn} ${styles.iconBtnDanger}`} onClick={() => removeUrl(index)} disabled={isSubmitting} aria-label={`Quitar captura ${index + 1}`}>
                                <Trash2 size={15} aria-hidden="true" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className={styles.hint}>Opcional: agrega capturas adicionales para activar el carrusel y la vista ampliada en el portafolio.</p>
                  )}
                  <p className={styles.hint}>
                    Usa el ícono de ojo para mostrar u ocultar cada captura en el portafolio público sin eliminarla, y la estrella para elegir la portada.
                  </p>
                </div>
              </details>
            );
          }}
        />

        <Controller
          name="skillIds"
          control={control}
          render={({ field, fieldState }) => (
            <SkillSelector skills={skills.data?.data ?? []} selectedIds={field.value} onChange={field.onChange}
              disabled={isSubmitting} error={fieldState.error?.message} loading={skills.isLoading} loadError={skills.isError}
              onRetry={() => void skills.refetch()} onCreatingChange={setCreatingSkill} />
          )}
        />
        <details className={styles.disclosure} open={errors.caseStudy ? true : undefined}>
          <summary>Caso de estudio <span className={styles.hint}>(opcional)</span></summary>
          <fieldset className={`${styles.fieldset} ${styles.fields}`} disabled={isSubmitting}>
            {caseStudyFields.map(({ key, label }) => (
              <AdminTextarea
                key={key}
                label={label}
                rows={4}
                maxLength={1500}
                {...register(`caseStudy.${key}`)}
                error={errors.caseStudy?.[key]?.message}
              />
            ))}
          </fieldset>
        </details>
        {errors.root?.server?.message && <p role="alert" className={styles.notice}>{errors.root.server.message}</p>}
        <AdminFormActions busy={busy} onClose={handleClose} submitLabel={projectToEdit ? 'Guardar cambios' : 'Crear proyecto'} />
      </form>
    </Modal>
  );
}
