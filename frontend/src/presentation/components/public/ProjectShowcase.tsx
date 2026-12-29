'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, ShieldCheck, X } from 'lucide-react';
import { canOptimizeProjectImage } from '../../utils/projectImageOptimization';
import { collectProjectImages } from '../../utils/publicHttpUrl';
import {
  hasSimulatedSensitiveData,
  isLikelyPortraitProjectImage,
  SIMULATED_DATA_DISCLAIMER_FULL,
} from '../../utils/projectMediaHints';
import { ProjectPreview } from './ProjectPreview';
import styles from './ProjectShowcase.module.css';

export type ProjectChapter = { id: string; title: string; text: string };

function formatCaptureLabel(url: string, index: number): string {
  const filename = url.split('/').pop()?.replace(/\.[a-z0-9]+$/i, '') ?? '';
  const cleaned = filename.replace(/^\d+-/, '').replace(/-/g, ' ').trim();
  if (!cleaned) return `Captura ${index + 1}`;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function ProjectShowcase({
  chapters,
  imageUrl,
  galleryUrls,
  title,
  headingLevel: Heading,
  compact = false,
}: {
  chapters: ProjectChapter[];
  imageUrl?: string | null;
  galleryUrls?: string[] | null;
  title: string;
  headingLevel: 'h2' | 'h4';
  compact?: boolean;
}) {
  const list = useRef<HTMLOListElement>(null);
  const figure = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [orientations, setOrientations] = useState<Record<string, 'portrait' | 'landscape'>>({});

  const story = chapters.filter((chapter) => chapter.title.trim() && chapter.text.trim());
  const allImages = collectProjectImages(imageUrl, galleryUrls);
  const images = allImages.filter((url) => !unavailable.includes(url));
  const safeImageIndex = images.length > 0 ? activeImage % images.length : 0;
  const source = images[safeImageIndex] ?? null;
  const hasGallery = images.length > 1;
  const guided = Boolean(source) && story.length > 1;
  const current = story[activeChapter] ?? story[0];
  const currentOrientation = source
    ? (orientations[source] ?? (isLikelyPortraitProjectImage(source) ? 'portrait' : 'landscape'))
    : 'landscape';
  const isPortrait = currentOrientation === 'portrait';
  const showDisclaimer = hasSimulatedSensitiveData(allImages);

  const stepImage = (delta: -1 | 1) => {
    if (!images.length) return;
    setActiveImage((prev) => (prev + delta + images.length) % images.length);
  };

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (lightboxOpen) {
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [lightboxOpen]);

  useEffect(() => {
    if (!lightboxOpen || !hasGallery) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setActiveImage((prev) => (prev - 1 + images.length) % images.length);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setActiveImage((prev) => (prev + 1) % images.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, hasGallery, images.length]);

  useEffect(() => {
    const track = list.current;
    const panel = figure.current;
    if (!guided || !track || !panel) return;

    const pinned = window.matchMedia('(min-width: 900px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)');
    let inView = false;
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!pinned.matches || !inView) return;

      const steps = Array.from(track.children);
      const height = window.innerHeight;
      const scrollHeight = document.scrollingElement?.scrollHeight ?? height;
      const remaining = Math.max(0, scrollHeight - window.scrollY - height);
      const lastTop = steps.at(-1)?.getBoundingClientRect().top ?? height;
      // Keep the last chapter reachable even when the document cannot scroll further.
      const readingLine = Math.max(height * .54, Math.min(height * .86, lastTop - remaining + height * .1));
      let next = 0;

      for (const [index, step] of steps.entries()) {
        if (step.getBoundingClientRect().top > readingLine) break;
        next = index;
      }

      setActiveChapter(next);
    };

    const schedule = () => {
      if (pinned.matches && inView && !frame) frame = window.requestAnimationFrame(update);
    };

    const intersection = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    });
    const resize = new ResizeObserver((entries) => {
      if (entries.some(({ target }) => target === panel)) {
        panel.style.setProperty('--showcase-frame-height', `${panel.getBoundingClientRect().height}px`);
      }
      schedule();
    });
    intersection.observe(track);
    resize.observe(track);
    resize.observe(panel, { box: 'border-box' });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    pinned.addEventListener('change', schedule);

    return () => {
      window.cancelAnimationFrame(frame);
      intersection.disconnect();
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      pinned.removeEventListener('change', schedule);
    };
  }, [guided]);

  if (!source && !story.length) return null;

  return (
    <div
      className={styles.showcase}
      data-project-showcase
      data-guided={guided || undefined}
      data-compact={compact || undefined}
      data-orientation={currentOrientation}
    >
      {source && (
        <figure ref={figure} className={styles.figure} data-showcase-frame data-orientation={currentOrientation}>
          <div className={styles.stage} data-orientation={currentOrientation}>
            <ProjectPreview
              key={source}
              src={source}
              title={`${title} — ${formatCaptureLabel(source, safeImageIndex)}`}
              optimized={canOptimizeProjectImage(source)}
              sizes="(min-width: 1280px) 47rem, (min-width: 900px) 60vw, 92vw"
              onUnavailable={() => setUnavailable((prev) => (prev.includes(source) ? prev : [...prev, source]))}
              onOrientationChange={(detected) => {
                setOrientations((prev) => (prev[source] === detected ? prev : { ...prev, [source]: detected }));
              }}
            />
            {hasGallery && (
              <>
                <button
                  type="button"
                  className={`${styles.navBtn} ${styles.navPrev}`}
                  onClick={() => stepImage(-1)}
                  aria-label="Captura anterior"
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={`${styles.navBtn} ${styles.navNext}`}
                  onClick={() => stepImage(1)}
                  aria-label="Siguiente captura"
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </>
            )}
            <div className={styles.stageToolbar}>
              {hasGallery && (
                <span className={styles.counter} aria-live="polite">
                  {safeImageIndex + 1} / {images.length}
                </span>
              )}
              <button
                type="button"
                className={styles.expandBtn}
                onClick={() => setLightboxOpen(true)}
                aria-label={`Ampliar captura de ${title}`}
              >
                <Maximize2 size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          {hasGallery && (
            <div className={styles.thumbs} role="tablist" aria-label={`Galería de capturas de ${title}`}>
              {images.map((url, index) => {
                const thumbPortrait = (orientations[url] ?? (isLikelyPortraitProjectImage(url) ? 'portrait' : 'landscape')) === 'portrait';
                return (
                  <button
                    key={url}
                    type="button"
                    role="tab"
                    aria-selected={index === safeImageIndex}
                    aria-label={`Ver captura ${index + 1}: ${formatCaptureLabel(url, index)}`}
                    className={`${styles.thumbBtn} ${thumbPortrait ? styles.thumbBtnPortrait : ''}`}
                    data-active={index === safeImageIndex || undefined}
                    onClick={() => setActiveImage(index)}
                  >
                    <Image
                      src={url}
                      alt=""
                      fill
                      sizes={thumbPortrait ? '56px' : '96px'}
                      unoptimized={!canOptimizeProjectImage(url)}
                      loading="lazy"
                    />
                  </button>
                );
              })}
            </div>
          )}

          {showDisclaimer && (
            <p className={styles.privacyNotice} role="note" data-testid="simulated-data-disclaimer">
              <ShieldCheck size={15} className={styles.privacyIcon} aria-hidden="true" />
              <span>{SIMULATED_DATA_DISCLAIMER_FULL}</span>
            </p>
          )}

          {guided && current && (
            <figcaption className={styles.caption} aria-hidden="true">
              <span className={styles.progress}>
                {story.map(({ id }, index) => <span key={id} data-progress={index <= activeChapter || undefined} />)}
              </span>
              <span>{current.title}</span>
            </figcaption>
          )}
        </figure>
      )}

      {story.length > 0 && (
        <ol ref={list} className={styles.story} aria-label="Caso de estudio">
          {story.map((chapter) => (
            <li key={chapter.id} id={chapter.id} className={styles.chapter} data-current={guided && current?.id === chapter.id ? '' : undefined}>
              <Heading>{chapter.title}</Heading>
              <p>{chapter.text}</p>
            </li>
          ))}
        </ol>
      )}

      {source && (
        <dialog
          ref={dialog}
          className={styles.lightbox}
          aria-label={`Vista ampliada de ${title}`}
          onClose={() => setLightboxOpen(false)}
          onClick={(event) => {
            if (event.target === dialog.current) setLightboxOpen(false);
          }}
        >
          <div className={styles.lightboxHeader}>
            <span className={styles.lightboxTitle}>
              {title} · {formatCaptureLabel(source, safeImageIndex)}
              {hasGallery ? ` (${safeImageIndex + 1}/${images.length})` : ''}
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
              src={source}
              alt={`Vista ampliada de ${title} — ${formatCaptureLabel(source, safeImageIndex)}`}
              className={`${styles.lightboxImg} ${isPortrait ? styles.lightboxImgPortrait : ''}`}
            />
            {hasGallery && (
              <>
                <button
                  type="button"
                  className={`${styles.navBtn} ${styles.navPrev}`}
                  onClick={() => stepImage(-1)}
                  aria-label="Captura anterior"
                >
                  <ChevronLeft size={22} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={`${styles.navBtn} ${styles.navNext}`}
                  onClick={() => stepImage(1)}
                  aria-label="Siguiente captura"
                >
                  <ChevronRight size={22} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
          {showDisclaimer && (
            <div className={styles.lightboxDisclaimer}>
              <ShieldCheck size={14} aria-hidden="true" />
              <span>{SIMULATED_DATA_DISCLAIMER_FULL}</span>
            </div>
          )}
        </dialog>
      )}
    </div>
  );
}
