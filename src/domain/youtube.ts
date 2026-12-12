const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);

export const YOUTUBE_SAMPLE_DURATION_SECONDS = 5;

export function isYouTubeVideoId(value: unknown): value is string {
  return typeof value === 'string' && VIDEO_ID_PATTERN.test(value);
}

export function isValidYouTubeStartSeconds(value: unknown): boolean {
  return value === undefined || (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0
  );
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  startSeconds: number | undefined,
  origin: string,
): string {
  const query = new URLSearchParams({
    playsinline: '1',
    origin,
    autoplay: '1',
    controls: '1',
  });
  const start = startSeconds ?? 0;
  if (startSeconds !== undefined && startSeconds > 0) {
    query.set('start', String(startSeconds));
  }
  query.set('end', String(start + YOUTUBE_SAMPLE_DURATION_SECONDS));
  return `https://www.youtube.com/embed/${videoId}?${query.toString()}`;
}

export function parseYouTubeVideoId(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' || !YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) {
    return null;
  }

  if (url.hostname.toLowerCase() === 'youtu.be') {
    const [videoId] = url.pathname.split('/').filter(Boolean);
    return isYouTubeVideoId(videoId) ? videoId : null;
  }

  if (url.pathname === '/watch') {
    const videoId = url.searchParams.get('v');
    return isYouTubeVideoId(videoId) ? videoId : null;
  }

  const pathMatch = url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})\/?$/);
  return pathMatch && isYouTubeVideoId(pathMatch[1]) ? pathMatch[1] : null;
}
