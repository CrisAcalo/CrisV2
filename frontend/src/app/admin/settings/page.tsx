'use client';

import { useState, type FormEvent } from 'react';
import { Linkedin, RefreshCw, Save } from 'lucide-react';
import { toast } from 'sonner';
import { LinkedInPreviewDialog } from '../../../presentation/components/admin/LinkedInPreviewDialog';
import { AdminAction } from '../../../presentation/components/admin/AdminAction';
import { AdminPageHeader } from '../../../presentation/components/admin/AdminPageHeader';
import { AdminState } from '../../../presentation/components/admin/AdminState';
import { useSettings, useUpdateSettings } from '../../../presentation/hooks/useSettings';
import { useSyncLinkedIn } from '../../../presentation/hooks/useLinkedIn';
import { getApiErrorMessage } from '../../../presentation/utils/apiErrors';

export default function AdminSettingsPage() {
  const settings = useSettings();
  const updateSettings = useUpdateSettings();
  const { preview, confirm } = useSyncLinkedIn();
  const [draft, setDraft] = useState<string | null>(null);
  const savedUrn = settings.data?.data?.linkedInUrn?.trim() ?? '';
  const urn = draft ?? savedUrn;
  const changed = urn.trim() !== savedUrn;
  const imports = [
    { label: 'Experiencia', section: 'experiences' },
    { label: 'Educación', section: 'educations' },
    { label: 'Certificados', section: 'certificates' },
  ] as const;
  const syncing = preview.isPending || confirm.isPending;
  const syncDisabled = !savedUrn || changed || updateSettings.isPending || syncing;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changed || syncing || updateSettings.isPending) return;

    try {
      await updateSettings.mutateAsync({ linkedInUrn: urn.trim() || null });
      setDraft(null);
      toast.success('Configuración guardada');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No se pudo guardar la configuración'));
    }
  }

  return (
    <div className="admin-settings">
      <AdminPageHeader title="Configuración" description="Conecta tu perfil e importa registros desde LinkedIn." />
      {settings.isPending ? (
        <AdminState kind="loading" title="Cargando configuración…" />
      ) : settings.isError ? (
        <AdminState kind="error" title="No se pudo cargar la configuración" onRetry={() => { void settings.refetch(); }} />
      ) : (
        <div className="admin-settings-content">
          <section className="admin-section" aria-labelledby="linkedin-profile">
            <div className="admin-section-head">
              <h2 id="linkedin-profile"><Linkedin size={20} aria-hidden="true" /> Perfil de LinkedIn</h2>
            </div>
            <form className="admin-section-body" onSubmit={save}>
              <div>
                <label htmlFor="linkedin-urn">Identificador de LinkedIn (URN)</label>
                <input
                  id="linkedin-urn"
                  value={urn}
                  onChange={(event) => setDraft(event.target.value)}
                  aria-describedby="linkedin-urn-help"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={updateSettings.isPending || syncing}
                />
                <p id="linkedin-urn-help" className="admin-settings-help">
                  Identifica el perfil que se usará para importar tu trayectoria.
                </p>
              </div>
              <div>
                <AdminAction
                  type="submit"
                  tone="primary"
                  icon={<Save size={17} aria-hidden="true" />}
                  pending={updateSettings.isPending}
                  disabled={!changed || syncing}
                >
                  Guardar cambios
                </AdminAction>
              </div>
            </form>
          </section>

          <section className="admin-section" aria-labelledby="linkedin-import">
            <div className="admin-section-head">
              <h2 id="linkedin-import"><RefreshCw size={19} aria-hidden="true" /> Importar desde LinkedIn</h2>
            </div>
            <div className="admin-section-body">
              <p className="admin-section-note">
                Cada consulta consume cuota del proveedor. Revisa los resultados antes de publicar. Tus ediciones y la papelera se conservan.
              </p>
              {(changed || !savedUrn) && (
                <p className="admin-settings-help" role="status">Guarda el identificador del perfil para habilitar la sincronización.</p>
              )}
              <ul className="admin-sync-list">
                {imports.map(({ label, section }) => (
                  <li className="admin-sync-row" key={label}>
                    <h3>{label}</h3>
                    <AdminAction
                      aria-label={`Revisar ${label.toLowerCase()}`}
                      icon={<RefreshCw size={17} aria-hidden="true" />}
                      disabled={syncDisabled}
                      pending={preview.isPending && preview.variables === section}
                      onClick={() => { if (!syncDisabled) preview.mutate(section); }}
                    >
                      {preview.isPending && preview.variables === section ? 'Consultando…' : 'Revisar'}
                    </AdminAction>
                  </li>
                ))}
              </ul>
              {preview.isSuccess && (
                <LinkedInPreviewDialog
                  preview={preview.data}
                  label={imports.find(item => item.section === preview.variables)!.label}
                  pending={confirm.isPending}
                  error={confirm.error}
                  onClose={() => { preview.reset(); confirm.reset(); }}
                  onConfirm={selections => confirm.mutate({
                    section: preview.variables, previewId: preview.data.previewId, selections,
                  }, { onSuccess: () => preview.reset() })}
                />
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
