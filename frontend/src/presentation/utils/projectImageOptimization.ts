import { parseProjectImageHosts } from './projectImageHosts.cjs';

const allowedHosts = new Set(parseProjectImageHosts(process.env.NEXT_PUBLIC_PROJECT_IMAGE_HOSTS));
const LOCAL_PROJECT_IMAGE_PATTERN = /^\/projects\/[a-z0-9-]+\/[a-z0-9-]+\.(?:webp|png|jpe?g|avif)$/i;

export function canOptimizeProjectImage(source: string) {
  if (LOCAL_PROJECT_IMAGE_PATTERN.test(source)) return true;
  try {
    const url = new URL(source);
    return url.protocol === 'https:' && !url.port && !url.username && !url.password
      && allowedHosts.has(url.hostname);
  } catch {
    return false;
  }
}
