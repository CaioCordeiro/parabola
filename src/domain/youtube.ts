const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);

export function isYouTubeVideoId(value: unknown): value is string {
  return typeof value === 'string' && VIDEO_ID_PATTERN.test(value);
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
