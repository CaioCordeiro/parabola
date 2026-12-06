import { describe, expect, it } from 'vitest';
import { parseYouTubeVideoId } from './youtube';

describe('parseYouTubeVideoId', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?t=10', 'dQw4w9WgXcQ'],
    ['https://m.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
  ])('extracts a video ID from %s', (url, videoId) => {
    expect(parseYouTubeVideoId(url)).toBe(videoId);
  });

  it.each([
    'https://youtube.com/playlist?list=PL1234567890',
    'https://example.com/watch?v=dQw4w9WgXcQ',
    'javascript:alert(1)',
    'http://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=short',
    'not a URL',
  ])('rejects unsupported or unsafe link %s', (url) => {
    expect(parseYouTubeVideoId(url)).toBeNull();
  });
});
