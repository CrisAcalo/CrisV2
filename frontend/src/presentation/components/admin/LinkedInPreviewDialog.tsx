import { useState } from 'react';
import type { LinkedInPreview } from '../../../application/use-cases/LinkedInUseCase';
import { getApiErrorMessage, getApiStatus } from '../../utils/apiErrors';
import { Modal } from '../common/Modal';
import styles from './AdminDialog.module.css';

interface Props {
  label: string;
  preview: LinkedInPreview;
  pending: boolean;
  error: unknown;
  onClose: () => void;
  onConfirm: (selections: { index: number; target: string }[]) => void;
}

export function LinkedInPreviewDialog({ label, preview, pending, error, onClose, onConfirm }: Props) {
  const [choices, setChoices] = useState(() => preview.items.map(item => item.suggestedId ?? ''));
  const selections = choices.flatMap((target, index) => target ? [{ target, index }] : []);
  const publishing = selections.filter(row => row.target === 'create').length;
  const links = selections.filter(row => row.target !== 'create').map(row => row.target);
  const duplicate = new Set(links).size !== links.length;
  const stale = getApiStatus(error) === 409;

  return (
    <Modal isOpen title={`Revisar · ${label}`} onClose={onClose} busy={pending} size="lg">
      <div className={styles.form} style={{ overflowWrap: 'anywhere' }}>
        <p className={styles.hint}>
          La vista previa dura 10 minutos. Comprueba los vínculos sugeridos. Vincular mantiene el contenido
          y el estado del registro, incluso en la papelera. Solo se publicarán las filas que marques para añadir.
        </p>
        {preview.quota !== undefined && <p className={styles.hint}>Consultas restantes según el proveedor: {preview.quota}</p>}
        {preview.warnings.map((message, index) => <p className={styles.notice} key={index}>{message}</p>)}
        {!preview.items.length && <p>No hay registros válidos para importar.</p>}
        {preview.items.map((item, index) => (
          <div className={styles.field} key={index}>
            <strong>{item.title} · {item.organization}</strong>
            <p className={styles.hint}>
              {item.start.slice(0, 10)}{item.end ? ` – ${item.end.slice(0, 10)}` : ''}
            </p>
            {item.known ? <p className={styles.hint}>Ya registrado. Se conserva sin cambios.</p> : (
              <>
                {item.description && <details><summary>Descripción</summary>{item.description}</details>}
                {item.url && <p className={styles.hint}>{item.url}</p>}
                {!!item.skills.length && <p className={styles.hint}>{item.skills.join(' · ')}</p>}
                <select
                  className={styles.control}
                  aria-label={`Acción para ${item.title} en ${item.organization}`}
                  value={choices[index]}
                  disabled={pending || stale}
                  onChange={event => setChoices(choices.map((v, i) => i === index ? event.target.value : v))}
                >
                  <option value="">Omitir</option>
                  <option value="create">Añadir y publicar</option>
                  {preview.targets.map(target => (
                    <option value={target.id} key={target.id}>
                      Vincular · {target.title} · {target.organization} · {target.start.slice(0, 10)}
                      {target.archived && ' · Papelera'}{item.suggestedId === target.id && ' · Sugerido'}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        ))}
        {duplicate && <p className={styles.error} role="alert">Elige un registro distinto para cada vínculo.</p>}
        {!!error && <p className={styles.notice} role="alert">
          {getApiErrorMessage(error, 'No se pudo confirmar la importación. Cierra y vuelve a revisar la sección.')}
        </p>}
        <div className={styles.actions}>
          <button className={`${styles.action} ${styles.secondary}`} disabled={pending} onClick={onClose}>Cerrar</button>
          <button
            className={`${styles.action} ${styles.primary}`}
            disabled={!selections.length || pending || duplicate || stale}
            onClick={() => onConfirm(selections)}
          >
            {pending ? 'Guardando…' : `Publicar ${publishing} y vincular ${links.length}`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
