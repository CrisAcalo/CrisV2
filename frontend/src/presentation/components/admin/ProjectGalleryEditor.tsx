'use client';

import { useEffect, useId, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  GripHorizontal,
  Maximize2,
  Minimize2,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { publicImageUrl } from '../../utils/publicHttpUrl';
import styles from './AdminDialog.module.css';

export const MAX_GALLERY_ITEMS = 30;

interface DropTarget {
  index: number;
  position: 'before' | 'after';
}

interface ProjectGalleryEditorProps {
  urls: string[];
  hiddenUrls: string[];
  coverUrl: string;
  disabled: boolean;
  fieldError?: string;
  onChangeUrls: (nextUrls: string[]) => void;
  onToggleHidden: (url: string) => void;
  onRemoveHidden: (url: string) => void;
  onSetCover: (url: string) => void;
}

const UPPERCASE_WORDS = new Set([
  'ia', 'ai', 'crm', 'pdf', 'qa', 'cms', 'soap', 'sap', 'seps',
  'etf', 'etfs', 'tui', 'ig', 'cc', 'icp', 'iso', 'api', 'b2b', 'ui', 'ux',
]);

function getFileName(url: string): string {
  const clean = url.split(/[?#]/)[0] ?? url;
  const parts = clean.split('/').filter(Boolean);
  return parts.at(-1) ?? url;
}

function formatCaptureLabel(url: string): string {
  const file = getFileName(url)
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/^\d+[-_.\s]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (!file) return getFileName(url);
  return file
    .split(/\s+/)
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (UPPERCASE_WORDS.has(lower)) return lower.toUpperCase();
      return idx === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
    })
    .join(' ');
}

interface GalleryWorkspaceProps {
  expanded: boolean;
  urls: string[];
  activeUrl: string;
  activeIndex: number;
  hiddenSet: Set<string>;
  coverUrl: string;
  disabled: boolean;
  onSelectIndex: (index: number) => void;
  onSelectUrl: (url: string) => void;
  onChangeUrls: (nextUrls: string[]) => void;
  onToggleHidden: (url: string) => void;
  onSetCover: (url: string) => void;
  onRemoveIndex: (index: number) => void;
  onToggleExpanded: (next: boolean) => void;
}

function GalleryWorkspace({
  expanded,
  urls,
  activeUrl,
  activeIndex,
  hiddenSet,
  coverUrl,
  disabled,
  onSelectIndex,
  onSelectUrl,
  onChangeUrls,
  onToggleHidden,
  onSetCover,
  onRemoveIndex,
  onToggleExpanded,
}: GalleryWorkspaceProps) {
  const stripRef = useRef<HTMLOListElement>(null);
  const dragIndexRef = useRef<number | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  const activeIsHidden = hiddenSet.has(activeUrl);
  const activeIsCover = coverUrl.trim() === activeUrl;

  function scrollCardIntoView(index: number) {
    requestAnimationFrame(() => {
      const card = stripRef.current?.querySelector<HTMLElement>(`[data-gallery-index="${index}"]`);
      card?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    });
  }

  function handleSelectIndex(index: number) {
    onSelectIndex(index);
    scrollCardIntoView(index);
  }

  function scrollStrip(direction: -1 | 1) {
    const strip = stripRef.current;
    if (!strip) return;
    const distance = Math.max(280, Math.round(strip.clientWidth * 0.72));
    strip.scrollBy({ left: direction * distance, behavior: 'smooth' });
  }

  function reorderUrl(fromIndex: number, targetIndex: number, position: 'before' | 'after') {
    if (fromIndex < 0 || fromIndex >= urls.length) return;
    if (targetIndex < 0 || targetIndex >= urls.length) return;

    let insertAt = position === 'before' ? targetIndex : targetIndex + 1;
    if (fromIndex < insertAt) {
      insertAt -= 1;
    }
    if (insertAt === fromIndex || insertAt < 0 || insertAt >= urls.length) return;

    const next = [...urls];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(insertAt, 0, moved);
    onChangeUrls(next);
    onSelectUrl(moved);
    scrollCardIntoView(insertAt);
  }

  function clearDragState() {
    dragIndexRef.current = null;
    setDraggingIndex(null);
    setDropTarget(null);
  }

  function handleDragStart(event: DragEvent<HTMLLIElement>, index: number) {
    if (disabled) {
      event.preventDefault();
      return;
    }
    dragIndexRef.current = index;
    setDraggingIndex(index);
    onSelectUrl(urls[index]);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
  }

  function autoScrollStrip(clientX: number) {
    const strip = stripRef.current;
    if (!strip) return;
    const rect = strip.getBoundingClientRect();
    const edgeThreshold = 56;
    if (clientX < rect.left + edgeThreshold) {
      strip.scrollLeft -= 18;
    } else if (clientX > rect.right - edgeThreshold) {
      strip.scrollLeft += 18;
    }
  }

  function handleCardDragOver(event: DragEvent<HTMLLIElement>, index: number) {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'move';
    autoScrollStrip(event.clientX);

    const fromIndex = dragIndexRef.current;
    if (fromIndex === null || fromIndex === index) {
      setDropTarget(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const midpoint = rect.left + rect.width / 2;
    const position: 'before' | 'after' =
      event.clientX === midpoint
        ? (fromIndex < index ? 'after' : 'before')
        : (event.clientX < midpoint ? 'before' : 'after');

    setDropTarget((prev) =>
      prev && prev.index === index && prev.position === position
        ? prev
        : { index, position },
    );
  }

  function handleStripDragOver(event: DragEvent<HTMLOListElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    autoScrollStrip(event.clientX);
  }

  function handleCardDrop(event: DragEvent<HTMLLIElement>, index: number) {
    event.preventDefault();
    event.stopPropagation();

    const parsed = Number.parseInt(event.dataTransfer.getData('text/plain'), 10);
    const fromIndex = dragIndexRef.current ?? (Number.isNaN(parsed) ? null : parsed);
    if (fromIndex === null || fromIndex === index) {
      clearDragState();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const midpoint = rect.left + rect.width / 2;
    const position: 'before' | 'after' =
      dropTarget && dropTarget.index === index
        ? dropTarget.position
        : event.clientX === midpoint
          ? (fromIndex < index ? 'after' : 'before')
          : (event.clientX < midpoint ? 'before' : 'after');

    reorderUrl(fromIndex, index, position);
    clearDragState();
  }

  function handleStripDrop(event: DragEvent<HTMLOListElement>) {
    event.preventDefault();
    const parsed = Number.parseInt(event.dataTransfer.getData('text/plain'), 10);
    const fromIndex = dragIndexRef.current ?? (Number.isNaN(parsed) ? null : parsed);
    if (fromIndex !== null && dropTarget) {
      reorderUrl(fromIndex, dropTarget.index, dropTarget.position);
    }
    clearDragState();
  }

  function handleStripDragLeave(event: DragEvent<HTMLOListElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDropTarget(null);
    }
  }

  return (
    <div className={`${styles.galleryWorkspace} ${expanded ? styles.galleryWorkspaceExpanded : ''}`}>
      <div className={`${styles.galleryPreviewStage} ${expanded ? styles.galleryPreviewStageExpanded : ''}`}>
        <div className={`${styles.galleryPreviewMedia} ${expanded ? styles.galleryPreviewMediaExpanded : ''}`}>
          <button
            type="button"
            className={`${styles.galleryStageNav} ${styles.galleryStageNavPrev}`}
            onClick={() => handleSelectIndex(activeIndex - 1)}
            disabled={activeIndex <= 0}
            aria-label="Captura anterior"
            title="Captura anterior"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`${styles.galleryPreviewZoomTrigger} ${expanded ? styles.galleryPreviewZoomTriggerExpanded : ''}`}
            onClick={() => onToggleExpanded(!expanded)}
            aria-label={expanded ? 'Reducir vista de galería' : 'Ampliar galería a pantalla casi completa'}
            title={expanded ? 'Clic para reducir vista' : 'Clic para ver más grande'}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeUrl}
              alt={`Vista previa de captura ${activeIndex + 1}: ${formatCaptureLabel(activeUrl)}`}
              className={`${styles.galleryPreviewImg} ${expanded ? styles.galleryPreviewImgExpanded : ''} ${activeIsHidden ? styles.galleryPreviewImgHidden : ''}`}
              draggable={false}
            />
          </button>

          <button
            type="button"
            className={`${styles.galleryStageNav} ${styles.galleryStageNavNext}`}
            onClick={() => handleSelectIndex(activeIndex + 1)}
            disabled={activeIndex >= urls.length - 1}
            aria-label="Captura siguiente"
            title="Captura siguiente"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>

          <div className={styles.galleryPreviewOverlay}>
            <span className={styles.galleryCounter}>
              {activeIndex + 1} / {urls.length}
            </span>
            {activeIsCover && <span className={styles.galleryBadgeCover}>Portada</span>}
            {activeIsHidden && <span className={styles.galleryBadgeHidden}>Oculta en portafolio</span>}
          </div>

          {!expanded && (
            <button
              type="button"
              className={styles.galleryExpandCornerBtn}
              onClick={() => onToggleExpanded(true)}
              aria-label="Ampliar galería"
              title="Ampliar galería a pantalla casi completa"
            >
              <Maximize2 size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className={styles.galleryPreviewBar}>
          <div className={styles.galleryPreviewInfo}>
            <strong className={styles.galleryPreviewTitle}>{formatCaptureLabel(activeUrl)}</strong>
            <span className={styles.galleryUrl} title={activeUrl}>{activeUrl}</span>
          </div>
          <div className={styles.galleryPreviewActions}>
            <button
              type="button"
              className={`${styles.galleryPillBtn} ${!activeIsHidden ? styles.galleryPillActive : styles.galleryPillMuted}`}
              onClick={() => onToggleHidden(activeUrl)}
              disabled={disabled}
              aria-pressed={!activeIsHidden}
              title={activeIsHidden ? 'Mostrar en el portafolio público' : 'Ocultar del portafolio público'}
            >
              {activeIsHidden ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
              <span>{activeIsHidden ? 'Oculta' : 'Visible'}</span>
            </button>
            <button
              type="button"
              className={`${styles.galleryPillBtn} ${activeIsCover ? styles.galleryPillCover : ''}`}
              onClick={() => onSetCover(activeUrl)}
              disabled={disabled || activeIsCover}
              title={activeIsCover ? 'Imagen principal actual' : 'Usar como imagen principal'}
            >
              <Star size={14} aria-hidden="true" />
              <span>{activeIsCover ? 'Portada' : 'Usar portada'}</span>
            </button>
            <button
              type="button"
              className={styles.galleryPillBtn}
              onClick={() => onToggleExpanded(!expanded)}
              aria-label={expanded ? 'Reducir galería' : 'Ampliar galería'}
              title={expanded ? 'Volver a vista integrada' : 'Ver galería en pantalla casi completa'}
            >
              {expanded ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
              <span>{expanded ? 'Reducir' : 'Ampliar'}</span>
            </button>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
              onClick={() => onRemoveIndex(activeIndex)}
              disabled={disabled}
              aria-label={`Quitar captura ${activeIndex + 1}`}
              title="Quitar de la galería"
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className={styles.galleryStripWrap}>
        <button
          type="button"
          className={styles.galleryStripNav}
          onClick={() => scrollStrip(-1)}
          aria-label="Desplazar galería a la izquierda"
          title="Desplazar a la izquierda"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>

        <ol
          ref={stripRef}
          className={styles.galleryStrip}
          aria-label="Capturas configuradas (arrastra para reordenar)"
          onDragOver={handleStripDragOver}
          onDragLeave={handleStripDragLeave}
          onDrop={handleStripDrop}
        >
          {urls.map((url, index) => {
            const isHidden = hiddenSet.has(url);
            const isCover = coverUrl.trim() === url;
            const isSelected = url === activeUrl;
            const isDragging = draggingIndex === index;
            const isDropBefore = dropTarget?.index === index && dropTarget.position === 'before';
            const isDropAfter = dropTarget?.index === index && dropTarget.position === 'after';

            return (
              <li
                key={url}
                data-gallery-card="true"
                data-gallery-index={index}
                data-gallery-url={url}
                data-drop-position={isDropBefore ? 'before' : isDropAfter ? 'after' : undefined}
                draggable={!disabled}
                onClick={() => handleSelectIndex(index)}
                onDragStart={(event) => handleDragStart(event, index)}
                onDragOver={(event) => handleCardDragOver(event, index)}
                onDrop={(event) => handleCardDrop(event, index)}
                onDragEnd={clearDragState}
                className={[
                  styles.galleryCard,
                  expanded ? styles.galleryCardExpanded : '',
                  isSelected ? styles.galleryCardSelected : '',
                  isHidden ? styles.galleryCardHidden : '',
                  isDragging ? styles.galleryCardDragging : '',
                  isDropBefore ? styles.galleryCardDropBefore : '',
                  isDropAfter ? styles.galleryCardDropAfter : '',
                ].filter(Boolean).join(' ')}
              >
                <div className={styles.galleryCardTop}>
                  <span className={styles.galleryCardDrag} title="Arrastra para cambiar de posición">
                    <GripHorizontal size={14} aria-hidden="true" />
                    <span>#{index + 1}</span>
                  </span>
                  <div className={styles.galleryCardQuick}>
                    <button
                      type="button"
                      draggable={false}
                      className={`${styles.miniIconBtn} ${!isHidden ? styles.iconBtnVisible : styles.iconBtnMuted}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onToggleHidden(url);
                      }}
                      disabled={disabled}
                      aria-pressed={!isHidden}
                      aria-label={isHidden ? `Mostrar captura ${index + 1} en portafolio` : `Ocultar captura ${index + 1} del portafolio`}
                      title={isHidden ? 'Mostrar en portafolio' : 'Ocultar del portafolio'}
                    >
                      {isHidden ? <EyeOff size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      draggable={false}
                      className={`${styles.miniIconBtn} ${isCover ? styles.iconBtnCover : ''}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onSetCover(url);
                      }}
                      disabled={disabled || isCover}
                      aria-label={`Usar captura ${index + 1} como portada`}
                      title={isCover ? 'Portada actual' : 'Usar como portada'}
                    >
                      <Star size={13} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      draggable={false}
                      className={`${styles.miniIconBtn} ${styles.iconBtnDanger}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onRemoveIndex(index);
                      }}
                      disabled={disabled}
                      aria-label={`Quitar captura ${index + 1}`}
                      title="Quitar captura"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  draggable={false}
                  className={styles.galleryCardThumbBtn}
                  onClick={() => handleSelectIndex(index)}
                  aria-label={`Ver captura ${index + 1}: ${formatCaptureLabel(url)}`}
                  aria-current={isSelected ? 'true' : undefined}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Captura ${index + 1}`}
                    className={styles.galleryCardThumb}
                    loading="lazy"
                    draggable={false}
                  />
                  {(isCover || isHidden) && (
                    <div className={styles.galleryCardTags}>
                      {isCover && <span className={styles.galleryBadgeCover}>Portada</span>}
                      {isHidden && <span className={styles.galleryBadgeHidden}>Oculta</span>}
                    </div>
                  )}
                </button>

                <span className={styles.galleryCardName} title={url}>
                  {formatCaptureLabel(url)}
                </span>
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          className={styles.galleryStripNav}
          onClick={() => scrollStrip(1)}
          aria-label="Desplazar galería a la derecha"
          title="Desplazar a la derecha"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function ProjectGalleryEditor({
  urls,
  hiddenUrls,
  coverUrl,
  disabled,
  fieldError,
  onChangeUrls,
  onToggleHidden,
  onRemoveHidden,
  onSetCover,
}: ProjectGalleryEditorProps) {
  const inputId = useId();
  const expandedTitleId = useId();
  const expandedDialogRef = useRef<HTMLDialogElement>(null);

  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const hiddenSet = new Set(hiddenUrls);
  const hiddenCount = urls.filter((url) => hiddenSet.has(url)).length;
  const visibleCount = urls.length - hiddenCount;

  const activeUrl = selectedUrl && urls.includes(selectedUrl) ? selectedUrl : (urls[0] ?? null);
  const activeIndex = activeUrl ? urls.indexOf(activeUrl) : -1;
  const showExpanded = isExpanded && urls.length > 0 && Boolean(activeUrl);

  useEffect(() => {
    const dialog = expandedDialogRef.current;
    if (!dialog) return;
    if (showExpanded && !dialog.open) {
      dialog.showModal();
    } else if (!showExpanded && dialog.open) {
      dialog.close();
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [showExpanded]);

  function selectByIndex(index: number) {
    const target = urls[index];
    if (!target) return;
    setSelectedUrl(target);
  }

  function addUrl() {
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
    onChangeUrls([...urls, candidate]);
    setSelectedUrl(candidate);
    setNewGalleryUrl('');
    setGalleryError(null);
  }

  function removeUrl(index: number) {
    const removed = urls[index];
    const nextUrls = urls.filter((_, idx) => idx !== index);
    onChangeUrls(nextUrls);
    if (removed && hiddenSet.has(removed)) {
      onRemoveHidden(removed);
    }
    if (nextUrls.length === 0) {
      setIsExpanded(false);
      setSelectedUrl(null);
      return;
    }
    if (removed && removed === activeUrl) {
      setSelectedUrl(nextUrls[index] ?? nextUrls[index - 1] ?? null);
    }
  }

  function handleExpandedKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    event.stopPropagation();
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    if (event.key === 'ArrowLeft' && activeIndex > 0) {
      event.preventDefault();
      selectByIndex(activeIndex - 1);
    } else if (event.key === 'ArrowRight' && activeIndex < urls.length - 1) {
      event.preventDefault();
      selectByIndex(activeIndex + 1);
    }
  }

  return (
    <details className={styles.disclosure} open={urls.length > 0 || Boolean(fieldError) ? true : undefined}>
      <summary>
        Galería de capturas{' '}
        <span className={styles.hint}>
          ({visibleCount} visibles{hiddenCount > 0 ? ` · ${hiddenCount} ocultas` : ''} / {MAX_GALLERY_ITEMS})
        </span>
      </summary>
      <div className={styles.galleryEditor}>
        <div className={styles.galleryInputRow}>
          <input
            id={inputId}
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
            disabled={disabled || urls.length >= MAX_GALLERY_ITEMS}
          />
          <button
            type="button"
            className={`${styles.action} ${styles.secondary}`}
            onClick={addUrl}
            disabled={disabled || urls.length >= MAX_GALLERY_ITEMS}
          >
            <Plus size={16} aria-hidden="true" /> Agregar
          </button>
        </div>

        {(galleryError || fieldError) && (
          <p className={styles.error} role="alert">{galleryError ?? fieldError}</p>
        )}

        {urls.length > 0 && activeUrl ? (
          showExpanded ? (
            <div className={styles.galleryExpandedPlaceholder}>
              <span className={styles.hint}>La galería está abierta en vista ampliada.</span>
              <button
                type="button"
                className={styles.galleryPillBtn}
                onClick={() => setIsExpanded(false)}
              >
                <Minimize2 size={14} aria-hidden="true" /> Volver a vista integrada
              </button>
            </div>
          ) : (
            <GalleryWorkspace
              expanded={false}
              urls={urls}
              activeUrl={activeUrl}
              activeIndex={activeIndex}
              hiddenSet={hiddenSet}
              coverUrl={coverUrl}
              disabled={disabled}
              onSelectIndex={selectByIndex}
              onSelectUrl={setSelectedUrl}
              onChangeUrls={onChangeUrls}
              onToggleHidden={onToggleHidden}
              onSetCover={onSetCover}
              onRemoveIndex={removeUrl}
              onToggleExpanded={setIsExpanded}
            />
          )
        ) : (
          <p className={styles.hint}>
            Opcional: agrega capturas adicionales para activar el carrusel y la vista ampliada en el portafolio.
          </p>
        )}

        <p className={styles.hint}>
          Arrastra las miniaturas para reordenar, usa las flechas laterales para navegar, haz clic en «Ampliar» para ver la galería en pantalla casi completa, usa el ojo para ocultar o mostrar cada captura y la estrella para elegir la portada.
        </p>
      </div>

      <dialog
        ref={expandedDialogRef}
        className={styles.galleryExpandedDialog}
        aria-labelledby={expandedTitleId}
        onCancel={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setIsExpanded(false);
        }}
        onKeyDown={handleExpandedKeyDown}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setIsExpanded(false);
          }
        }}
      >
        {showExpanded && activeUrl && (
          <div className={styles.galleryExpandedShell}>
            <div className={styles.galleryExpandedHeader}>
              <div className={styles.galleryExpandedHeading}>
                <h3 id={expandedTitleId}>Galería de capturas</h3>
                <span className={styles.hint}>
                  {visibleCount} visibles{hiddenCount > 0 ? ` · ${hiddenCount} ocultas` : ''} / {MAX_GALLERY_ITEMS} · Arrastra para reordenar · Usa ← / → para navegar
                </span>
              </div>
              <button
                type="button"
                className={styles.galleryPillBtn}
                onClick={() => setIsExpanded(false)}
                aria-label="Cerrar vista ampliada"
              >
                <Minimize2 size={15} aria-hidden="true" />
                <span>Cerrar vista ampliada</span>
              </button>
            </div>
            <div className={styles.galleryExpandedBody}>
              <GalleryWorkspace
                expanded
                urls={urls}
                activeUrl={activeUrl}
                activeIndex={activeIndex}
                hiddenSet={hiddenSet}
                coverUrl={coverUrl}
                disabled={disabled}
                onSelectIndex={selectByIndex}
                onSelectUrl={setSelectedUrl}
                onChangeUrls={onChangeUrls}
                onToggleHidden={onToggleHidden}
                onSetCover={onSetCover}
                onRemoveIndex={removeUrl}
                onToggleExpanded={setIsExpanded}
              />
            </div>
          </div>
        )}
      </dialog>
    </details>
  );
}
