'use client';

import { useEffect, useId, useState } from 'react';
import { Controller, useForm, useWatch, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Modal } from '../common/Modal';
import { SkillSelector } from '../common/SkillSelector';
import { useCreateProject, useUpdateProject } from '../../hooks/useProjects';
import { useSkills } from '../../hooks/useSkills';
import type { Project } from '../../../domain/entities';
import { projectPayload } from '../../../application/use-cases/projectPayload';
import { maxBodyBytes, measureJsonBody } from '../../../infrastructure/api/jsonBody';
import { PROJECT_STATUS_META, PROJECT_STATUS_OPTIONS, resolveProjectStatus } from '../../utils/projectStatus';
import { AdminFormActions, AdminInput, AdminTextarea } from './AdminFormFields';
import { httpUrlField, projectImageUrlField, showFormError } from './adminFormValidation';
import { MAX_GALLERY_ITEMS, ProjectGalleryEditor } from './ProjectGalleryEditor';
import styles from './AdminDialog.module.css';

const caseStudyFields = [
  { key: 'problem', label: 'Problema' },
  { key: 'contribution', label: 'Mi aporte' },
  { key: 'decision', label: 'Decisión técnica' },
  { key: 'outcome', label: 'Resultado' },
] as const;
const caseStudyText = z.string().trim().max(1500, 'Usa un máximo de 1500 caracteres');
const projectStatusField = z.enum(['DRAFT', 'PUBLISHED', 'FEATURED', 'PRIMARY']);

const schema = z.object({
  title: z.string().trim().min(1, 'Escribe el título del proyecto'),
  description: z.string().trim(),
  imageUrl: projectImageUrlField,
  galleryUrls: z.array(projectImageUrlField).max(MAX_GALLERY_ITEMS, `Máximo ${MAX_GALLERY_ITEMS} capturas en la galería`),
  hiddenGalleryUrls: z.array(projectImageUrlField).max(MAX_GALLERY_ITEMS, `Máximo ${MAX_GALLERY_ITEMS} capturas ocultas`),
  liveUrl: httpUrlField,
  repoUrl: httpUrlField,
  skillIds: z.array(z.string()),
  status: projectStatusField,
  caseStudy: z.object({ problem: caseStudyText, contribution: caseStudyText, decision: caseStudyText, outcome: caseStudyText }),
});

type Values = z.infer<typeof schema>;
const defaults: Values = {
  title: '', description: '', imageUrl: '', galleryUrls: [], hiddenGalleryUrls: [], liveUrl: '', repoUrl: '', skillIds: [], status: 'DRAFT',
  caseStudy: { problem: '', contribution: '', decision: '', outcome: '' },
};

const byteFormat = new Intl.NumberFormat('es-EC');

function ProjectActions({ control, includeStatus, busy, onClose, editing }: {
  control: Control<Values>;
  includeStatus: boolean;
  busy: boolean;
  onClose: () => void;
  editing: boolean;
}) {
  const sizeId = useId();
  const values = useWatch({ control, compute: fields => fields });
  const { bytes, excess } = measureJsonBody(projectPayload(values, includeStatus));
  return (
    <div>
      <div id={sizeId} className={styles.payloadSize} data-over={excess > 0}>
        <div>
          <span>Tamaño del envío</span>
          <span>{byteFormat.format(bytes)} / {byteFormat.format(maxBodyBytes)} bytes UTF-8</span>
        </div>
        <progress aria-label="Tamaño del envío en bytes" max={maxBodyBytes} value={Math.min(bytes, maxBodyBytes)} />
        {excess > 0 && <p role="alert">
          {excess === 1 ? 'Sobra 1 byte' : `Sobran ${byteFormat.format(excess)} bytes`}. Acorta los textos o quita capturas para guardar.
        </p>}
      </div>
      <AdminFormActions busy={busy} onClose={onClose} submitDisabled={excess > 0} describedBy={sizeId}
        submitLabel={editing ? 'Guardar cambios' : 'Crear proyecto'} />
    </div>
  );
}

export function ProjectFormModal({ isOpen, onClose, projectToEdit }: {
  isOpen: boolean;
  onClose: () => void;
  projectToEdit?: Project | null;
}) {
  const create = useCreateProject();
  const update = useUpdateProject();
  const skills = useSkills();
  const [creatingSkill, setCreatingSkill] = useState(false);
  const statusHintId = useId();
  const { register, handleSubmit, control, reset, setError, setValue, formState: { dirtyFields, errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });
  const currentStatus = useWatch({ control, name: 'status' }) ?? 'DRAFT';
  const currentImageUrl = useWatch({ control, name: 'imageUrl' });
  const hiddenGalleryUrls = useWatch({ control, name: 'hiddenGalleryUrls' }) ?? [];
  const busy = isSubmitting || creatingSkill;
  const includeStatus = !projectToEdit || Boolean(dirtyFields.status);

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
      status: resolveProjectStatus(projectToEdit),
      caseStudy: { ...defaults.caseStudy, ...projectToEdit.caseStudy },
    } : defaults);
  }, [isOpen, projectToEdit, reset]);

  function handleClose() {
    onClose();
  }

  function toggleHiddenUrl(url: string) {
    const exists = hiddenGalleryUrls.includes(url);
    const next = exists
      ? hiddenGalleryUrls.filter((item) => item !== url)
      : [...hiddenGalleryUrls, url];
    setValue('hiddenGalleryUrls', next, { shouldDirty: true });
  }

  function removeHiddenUrl(url: string) {
    if (!hiddenGalleryUrls.includes(url)) return;
    setValue('hiddenGalleryUrls', hiddenGalleryUrls.filter((item) => item !== url), { shouldDirty: true });
  }

  function setAsCover(url: string) {
    setValue('imageUrl', url, { shouldDirty: true, shouldValidate: true });
    if (hiddenGalleryUrls.includes(url)) {
      setValue('hiddenGalleryUrls', hiddenGalleryUrls.filter((item) => item !== url), { shouldDirty: true });
    }
  }

  async function submit(data: Values) {
    const payload = projectPayload(data, includeStatus);
    if (measureJsonBody(payload).excess > 0) return;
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
            <div className={styles.field}>
              <span className={styles.selectorLabel}>Estado y visibilidad</span>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <div className={styles.statusGrid} role="radiogroup" aria-label="Estado del proyecto" aria-describedby={statusHintId}>
                    {PROJECT_STATUS_OPTIONS.map((option) => {
                      const active = field.value === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          data-status-option={option.value}
                          className={`${styles.statusOption} ${active ? styles.statusOptionActive : ''}`}
                          onClick={() => field.onChange(option.value)}
                          disabled={isSubmitting}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              />
              <p id={statusHintId} className={styles.hint}>
                {PROJECT_STATUS_META[currentStatus].shortHint}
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
          render={({ field, fieldState }) => (
            <ProjectGalleryEditor
              key={projectToEdit?.id ?? 'new'}
              urls={field.value ?? []}
              hiddenUrls={hiddenGalleryUrls}
              coverUrl={currentImageUrl ?? ''}
              disabled={isSubmitting}
              fieldError={fieldState.error?.message}
              onChangeUrls={field.onChange}
              onToggleHidden={toggleHiddenUrl}
              onRemoveHidden={removeHiddenUrl}
              onSetCover={setAsCover}
            />
          )}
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
        <ProjectActions control={control} includeStatus={includeStatus} busy={busy} onClose={handleClose} editing={!!projectToEdit} />
      </form>
    </Modal>
  );
}
