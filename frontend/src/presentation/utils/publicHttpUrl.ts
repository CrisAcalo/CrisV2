const LOCAL_PROJECT_IMAGE_PATTERN = /^\/projects\/[a-z0-9-]+\/[a-z0-9-]+\.(?:webp|png|jpe?g|avif)$/i;

export function publicHttpUrl(value: string | null | undefined): string | null {
  const candidate = value?.trim();
  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

export function publicImageUrl(value: string | null | undefined): string | null {
  const candidate = value?.trim();
  if (!candidate) return null;
  if (LOCAL_PROJECT_IMAGE_PATTERN.test(candidate)) return candidate;
  return publicHttpUrl(candidate);
}

export function collectProjectImages(
  imageUrl?: string | null,
  galleryUrls?: string[] | null,
  hiddenGalleryUrls?: string[] | null,
): string[] {
  const hidden = new Set(
    (hiddenGalleryUrls ?? [])
      .map((raw) => publicImageUrl(raw))
      .filter((value): value is string => Boolean(value)),
  );
  const seen = new Set<string>();
  const images: string[] = [];
  for (const raw of [imageUrl, ...(galleryUrls ?? [])]) {
    const valid = publicImageUrl(raw);
    if (!valid || seen.has(valid) || hidden.has(valid)) continue;
    seen.add(valid);
    images.push(valid);
  }
  return images;
}
