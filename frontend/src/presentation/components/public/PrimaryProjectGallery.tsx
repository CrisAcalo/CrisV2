'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, ShieldCheck, X } from 'lucide-react';
import { canOptimizeProjectImage } from '../../utils/projectImageOptimization';
import { formatCaptureLabel } from '../../utils/formatCaptureLabel';
import { isLikelyPortraitProjectImage, SIMULATED_DATA_DISCLAIMER_SHORT } from '../../utils/projectMediaHints';
import styles from './PrimaryProjectGallery.module.css';

type PrimaryProjectGalleryProps = {
  images: string[];
  title: string;
  showPrivacyNotice: boolean;
};

export function PrimaryProjectGallery({
  images,
  title,
  showPrivacyNotice,
}: PrimaryProjectGalleryProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const [directUrls, setDirectUrls] = useState<string[]>([]);
  const [orientations, setOrientations] = useState<Record<string, 'portrait' | 'landscape'>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const visible = images.filter((url) => !failedUrls.includes(url));
  const count = visible.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;
  const activeUrl = visible[safeIndex] ?? null;
  const hasMultiple = count > 1;
  const activeLabel = activeUrl ? formatCaptureLabel(activeUrl, safeIndex) : '';
  const activeIndexLabel = String(safeIndex + 1).padStart(2, '0');

  const currentOrientation = activeUrl
    ? (orientations[activeUrl] ?? (isLikelyPortraitProjectImage(activeUrl) ? 'portrait' : 'landscape'))
    : 'landscape';
  const isPortrait = currentOrientation === 'portrait';

  const scrollRailToIndex = (nextIndex: number) => {
    const rail = railRef.current;
    const item = thumbRefs.current[nextIndex];
    if (!rail || !item) return;

    const railRect = rail.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();

    // Scroll only the rail container itself (never window.scrollY)
    if (rail.scrollHeight > rail.clientHeight + 2) {
      if (itemRect.top < railRect.top) {
        rail.scrollTo({ top: rail.scrollTop + (itemRect.top - railRect.top) - 10, behavior: 'smooth' });
      } else if (itemRect.bottom > railRect.bottom) {
        rail.scrollTo({ top: rail.scrollTop + (itemRect.bottom - railRect.bottom) + 10, behavior: 'smooth' });
      }
    } else if (rail.scrollWidth > rail.clientWidth + 2) {
      if (itemRect.left < railRect.left) {
        rail.scrollTo({ left: rail.scrollLeft + (itemRect.left - railRect.left) - 10, behavior: 'smooth' });
      } else if (itemRect.right > railRect.right) {
        rail.scrollTo({ left: rail.scrollLeft + (itemRect.right - railRect.right) + 10, behavior: 'smooth' });
      }
    }
  };

  const selectIndex = (index: number) => {
    if (!count) return;
    const next = (index + count) % count;
    setActiveIndex(next);
    scrollRailToIndex(next);
  };

  const stepImage = (delta: -1 | 1) => {
    if (!count) return;
    const next = (safeIndex + delta + count) % count;
    setActiveIndex(next);
    scrollRailToIndex(next);
  };

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (lightboxOpen) {
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [lightboxOpen]);

  useEffect(() => {
    if (!lightboxOpen || !hasMultiple) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setActiveIndex((prev) => (prev - 1 + count) % count);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % count);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, hasMultiple, count]);

  if (!activeUrl) return null;

  const canOpt = canOptimizeProjectImage(activeUrl);
  const isDirect = directUrls.includes(activeUrl);

  const stageImage = (
    <Image
      key={`${activeUrl}-${isDirect ? 'direct' : 'primary'}`}
      src={activeUrl}
      alt={`Captura ${safeIndex + 1} de ${title}: ${activeLabel}`}
      fill
      unoptimized={!canOpt || isDirect}
      sizes={isPortrait ? '(min-width: 960px) 20rem, 72vw' : '(min-width: 1200px) 54rem, (min-width: 960px) 68vw, 94vw'}
      loading="lazy"
      onLoad={(event) => {
        const { naturalWidth, naturalHeight } = event.currentTarget;
        if (naturalWidth > 0 && naturalHeight > 0) {
          const detected: 'portrait' | 'landscape' = naturalHeight > naturalWidth * 1.15 ? 'portrait' : 'landscape';
          setOrientations((prev) => (prev[activeUrl] === detected ? prev : { ...prev, [activeUrl]: detected }));
        }
      }}
      onError={() => {
        if (canOpt && !isDirect) {
          setDirectUrls((prev) => (prev.includes(activeUrl) ? prev : [...prev, activeUrl]));
        } else {
          setFailedUrls((prev) => (prev.includes(activeUrl) ? prev : [...prev, activeUrl]));
        }
      }}
    />
  );

  return (
    <div className={styles.viewer} data-primary-gallery>
      <div className={`${styles.stageRow} ${hasMultiple ? styles.stageRowWithRail : styles.stageRowSingle}`}>
        <div className={styles.mainStage}>
          <button
            type="button"
            className={`${styles.stageTrigger} ${isPortrait ? styles.stageTriggerPortrait : ''}`}
            onClick={() => setLightboxOpen(true)}
            aria-label={`Ampliar captura ${safeIndex + 1} de ${title}: ${activeLabel}`}
          >
            {isPortrait ? (
              <span className={styles.portraitStage}>
                <span className={styles.portraitBezel}>
                  <span className={styles.portraitScreen}>{stageImage}</span>
                </span>
              </span>
            ) : (
              stageImage
            )}
            <span className={styles.stageHint} aria-hidden="true">
              <Maximize2 size={14} />
            </span>
          </button>
        </div>

        {hasMultiple && (
          <div className={styles.railSlot}>
            <div ref={railRef} className={styles.rail} role="tablist" aria-label={`Capturas de ${title}`}>
              {visible.map((url, index) => {
                const isActive = index === safeIndex;
                const label = formatCaptureLabel(url, index);
                const thumbPortrait = (orientations[url] ?? (isLikelyPortraitProjectImage(url) ? 'portrait' : 'landscape')) === 'portrait';
                return (
                  <button
                    key={url}
                    ref={(el) => {
                      thumbRefs.current[index] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-active={isActive || undefined}
                    className={styles.railItem}
                    onClick={() => selectIndex(index)}
                  >
                    <span className={`${styles.railThumb} ${thumbPortrait ? styles.railThumbPortrait : ''}`}>
                      <Image
                        src={url}
                        alt=""
                        fill
                        sizes="88px"
                        unoptimized={!canOptimizeProjectImage(url)}
                        loading="lazy"
                      />
                    </span>
                    <span className={styles.railMeta}>
                      <span className={styles.railNum}>{String(index + 1).padStart(2, '0')}</span>
                      <span className={styles.railLabel}>{label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className={styles.bar}>
        <div className={styles.barInfo}>
          <p className={styles.activeCaption}>
            <span className={styles.activeNum}>{activeIndexLabel}</span>
            <span>{activeLabel}</span>
          </p>
          {showPrivacyNotice && (
            <p className={styles.privacyLine} role="note" data-testid="simulated-data-disclaimer">
              <ShieldCheck size={14} className={styles.privacyIcon} aria-hidden="true" />
              <span>{SIMULATED_DATA_DISCLAIMER_SHORT}</span>
            </p>
          )}
        </div>

        <div className={styles.barControls}>
          {hasMultiple && (
            <>
              <button
                type="button"
                className={styles.ctrlBtn}
                onClick={() => stepImage(-1)}
                aria-label="Captura anterior"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <span className={styles.counter} aria-live="polite">
                {safeIndex + 1} / {count}
              </span>
              <button
                type="button"
                className={styles.ctrlBtn}
                onClick={() => stepImage(1)}
                aria-label="Siguiente captura"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            className={styles.expandAction}
            onClick={() => setLightboxOpen(true)}
            aria-label={`Ampliar captura de ${title}`}
          >
            <Maximize2 size={14} aria-hidden="true" />
            <span>Ampliar</span>
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className={styles.lightbox}
        aria-label={`Vista ampliada de ${title}`}
        onClose={() => setLightboxOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) setLightboxOpen(false);
        }}
      >
        <div className={styles.lightboxHeader}>
          <span className={styles.lightboxTitle}>
            {title} · {activeLabel}
            {hasMultiple ? ` (${safeIndex + 1}/${count})` : ''}
          </span>
          <button
            type="button"
            className={styles.lightboxClose}
            onClick={() => setLightboxOpen(false)}
            aria-label="Cerrar vista ampliada"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.lightboxStage}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeUrl}
            alt={`Vista ampliada de ${title} — ${activeLabel}`}
            className={`${styles.lightboxImg} ${isPortrait ? styles.lightboxImgPortrait : ''}`}
          />
          {hasMultiple && (
            <>
              <button
                type="button"
                className={`${styles.lightboxNav} ${styles.lightboxPrev}`}
                onClick={() => stepImage(-1)}
                aria-label="Captura anterior"
              >
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={`${styles.lightboxNav} ${styles.lightboxNext}`}
                onClick={() => stepImage(1)}
                aria-label="Siguiente captura"
              >
                <ChevronRight size={22} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        {showPrivacyNotice && (
          <div className={styles.lightboxDisclaimer}>
            <ShieldCheck size={14} aria-hidden="true" />
            <span>{SIMULATED_DATA_DISCLAIMER_SHORT}</span>
          </div>
        )}
      </dialog>
    </div>
  );
}
