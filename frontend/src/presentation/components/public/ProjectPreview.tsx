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
  onUnavailable?: () => void;
  onOrientationChange?: (orientation: 'portrait' | 'landscape') => void;
};

export function ProjectPreview({
  src,
  gallery,
  title,
  optimized,
  sizes,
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

  const step = (delta: -1 | 1) => {
    setActiveIndex((prev) => (prev + delta + visible.length) % visible.length);
  };

  const imageElement = (
    <Image
      key={`${activeUrl}-${isDirect ? 'direct' : 'primary'}`}
      src={activeUrl}
      alt={`Vista previa ${safeIndex + 1} de ${title}`}
      fill
      unoptimized={!useOptimized || isDirect}
      sizes={isPortrait ? '(min-width: 900px) 18rem, 64vw' : sizes}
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
  );

  return (
    <div
      className={`portfolio-project-media ${hasMultiple ? styles.cardGallery : ''} ${isPortrait ? styles.portraitMedia : ''}`}
      data-orientation={orientation}
    >
      {isPortrait ? (
        <div className={styles.mobileStage}>
          <div className={styles.mobileDeviceFrame}>
            <span className={styles.mobileSpeaker} aria-hidden="true" />
            <div className={styles.mobileScreen}>{imageElement}</div>
          </div>
        </div>
      ) : (
        imageElement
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
