'use client';

import Image from 'next/image';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { canOptimizeProjectImage } from '../../utils/projectImageOptimization';
import { isLikelyPortraitProjectImage } from '../../utils/projectMediaHints';
import styles from './ProjectShowcase.module.css';

type ProjectPreviewProps = {
  src: string;
  gallery?: string[];
  title: string;
  optimized: boolean;
  sizes: string;
  variant?: 'default' | 'card';
  onUnavailable?: () => void;
  onOrientationChange?: (orientation: 'portrait' | 'landscape') => void;
};

export function ProjectPreview({
  src,
  gallery,
  title,
  optimized,
  sizes,
  variant = 'default',
  onUnavailable,
  onOrientationChange,
}: ProjectPreviewProps) {
  const candidates = gallery && gallery.length > 0 ? gallery : [src];
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const [directUrls, setDirectUrls] = useState<string[]>([]);
  const [orientations, setOrientations] = useState<Record<string, 'portrait' | 'landscape'>>({});

  const visible = candidates.filter((url) => !failedUrls.includes(url));
  if (!visible.length) return null;

  const safeIndex = activeIndex % visible.length;
  const activeUrl = visible[safeIndex];
  const useOptimized = gallery && gallery.length > 0 ? canOptimizeProjectImage(activeUrl) : optimized;
  const isDirect = directUrls.includes(activeUrl);
  const hasMultiple = visible.length > 1;
  const orientation = orientations[activeUrl] ?? (isLikelyPortraitProjectImage(activeUrl) ? 'portrait' : 'landscape');
  const isPortrait = orientation === 'portrait';
  const isCardTriptych = isPortrait && variant === 'card' && visible.length >= 2;

  const prevIndex = (safeIndex - 1 + visible.length) % visible.length;
  const nextIndex = (safeIndex + 1) % visible.length;

  const step = (delta: -1 | 1) => {
    setActiveIndex((prev) => (prev + delta + visible.length) % visible.length);
  };

  const renderPhoneImage = (url: string, index: number, isPrimary: boolean) => {
    const canOpt = gallery && gallery.length > 0 ? canOptimizeProjectImage(url) : optimized;
    const direct = directUrls.includes(url);
    return (
      <Image
        key={`${url}-${direct ? 'direct' : 'primary'}`}
        src={url}
        alt={isPrimary ? `Vista previa ${index + 1} de ${title}` : ''}
        aria-hidden={!isPrimary || undefined}
        fill
        unoptimized={!canOpt || direct}
        sizes={isPortrait ? '(min-width: 900px) 22rem, 70vw' : sizes}
        loading="lazy"
        onLoad={isPrimary ? (event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget;
          if (naturalWidth > 0 && naturalHeight > 0) {
            const detected: 'portrait' | 'landscape' = naturalHeight > naturalWidth * 1.15 ? 'portrait' : 'landscape';
            setOrientations((prev) => (prev[url] === detected ? prev : { ...prev, [url]: detected }));
            onOrientationChange?.(detected);
          }
        } : undefined}
        onError={isPrimary ? () => {
          if (canOpt && !direct) {
            setDirectUrls((prev) => (prev.includes(url) ? prev : [...prev, url]));
          } else {
            const nextFailed = [...failedUrls, url];
            setFailedUrls(nextFailed);
            if (nextFailed.length >= candidates.length) onUnavailable?.();
          }
        } : undefined}
      />
    );
  };

  return (
    <div
      className={[
        'portfolio-project-media',
        hasMultiple ? styles.cardGallery : '',
        isPortrait ? styles.portraitMedia : '',
        isPortrait && variant === 'card' ? styles.portraitCardMedia : '',
      ].filter(Boolean).join(' ')}
      data-orientation={orientation}
      data-preview-variant={variant}
    >
      {isPortrait ? (
        isCardTriptych ? (
          <div className={styles.mobileCardStage}>
            {visible.length >= 3 && (
              <button
                type="button"
                className={`${styles.mobileSidePhone} ${styles.mobileSideLeft}`}
                onClick={() => setActiveIndex(prevIndex)}
                aria-label={`Ver captura ${prevIndex + 1} de ${title}`}
                tabIndex={-1}
              >
                <div className={styles.mobileCardScreen}>
                  {renderPhoneImage(visible[prevIndex], prevIndex, false)}
                </div>
              </button>
            )}

            <div className={styles.mobileCardCenterPhone}>
              <div className={styles.mobileCardScreen}>
                {renderPhoneImage(activeUrl, safeIndex, true)}
              </div>
            </div>

            <button
              type="button"
              className={`${styles.mobileSidePhone} ${styles.mobileSideRight}`}
              onClick={() => setActiveIndex(nextIndex)}
              aria-label={`Ver captura ${nextIndex + 1} de ${title}`}
              tabIndex={-1}
            >
              <div className={styles.mobileCardScreen}>
                {renderPhoneImage(visible[nextIndex], nextIndex, false)}
              </div>
            </button>
          </div>
        ) : (
          <div className={`${styles.mobileStage} ${variant === 'card' ? styles.mobileStageCompact : ''}`}>
            <div className={`${styles.mobileDeviceFrame} ${variant === 'card' ? styles.mobileDeviceFrameCompact : ''}`}>
              <div className={`${styles.mobileScreen} ${variant === 'card' ? styles.mobileScreenCompact : ''}`}>
                {renderPhoneImage(activeUrl, safeIndex, true)}
              </div>
            </div>
          </div>
        )
      ) : (
        <Image
          key={`${activeUrl}-${isDirect ? 'direct' : 'primary'}`}
          src={activeUrl}
          alt={`Vista previa ${safeIndex + 1} de ${title}`}
          fill
          unoptimized={!useOptimized || isDirect}
          sizes={sizes}
          loading="lazy"
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget;
            if (naturalWidth > 0 && naturalHeight > 0) {
              const detected: 'portrait' | 'landscape' = naturalHeight > naturalWidth * 1.15 ? 'portrait' : 'landscape';
              setOrientations((prev) => (prev[activeUrl] === detected ? prev : { ...prev, [activeUrl]: detected }));
              onOrientationChange?.(detected);
            }
          }}
          onError={() => {
            if (useOptimized && !isDirect) {
              setDirectUrls((prev) => (prev.includes(activeUrl) ? prev : [...prev, activeUrl]));
            } else {
              const nextFailed = [...failedUrls, activeUrl];
              setFailedUrls(nextFailed);
              if (nextFailed.length >= candidates.length) onUnavailable?.();
            }
          }}
        />
      )}
      {hasMultiple && (
        <>
          <button
            type="button"
            className={`${styles.navBtn} ${styles.navPrev}`}
            onClick={() => step(-1)}
            aria-label={`Captura anterior de ${title}`}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.navBtn} ${styles.navNext}`}
            onClick={() => step(1)}
            aria-label={`Siguiente captura de ${title}`}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <span className={styles.counter} aria-live="polite">
            {safeIndex + 1} / {visible.length}
          </span>
        </>
      )}
    </div>
  );
}
