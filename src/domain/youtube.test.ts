import { describe, expect, it } from 'vitest';
import {
  buildYouTubeEmbedUrl,
  isValidYouTubeStartSeconds,
  parseYouTubeVideoId,
  YOUTUBE_SAMPLE_DURATION_SECONDS,
} from './youtube';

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

describe('YouTube sample timing', () => {
  it.each([
    [undefined, true],
    [0, true],
    [10, true],
    [-1, false],
    [1.5, false],
    ['10', false],
  ])('validates start %s', (startSeconds, valid) => {
    expect(isValidYouTubeStartSeconds(startSeconds)).toBe(valid);
  });

  it('creates a 5-second embed URL beginning at the selected time and requests autoplay', () => {
    const url = new URL(
      buildYouTubeEmbedUrl('dQw4w9WgXcQ', 35, 'https://parabola.example'),
    );

    expect(url.origin).toBe('https://www.youtube.com');
    expect(url.pathname).toBe('/embed/dQw4w9WgXcQ');
    expect(url.searchParams.get('start')).toBe('35');
    expect(url.searchParams.get('end')).toBe(
      String(35 + YOUTUBE_SAMPLE_DURATION_SECONDS),
    );
    expect(url.searchParams.get('autoplay')).toBe('1');
    expect(url.searchParams.get('controls')).toBe('1');
    expect(url.searchParams.get('origin')).toBe('https://parabola.example');
  });

  it('uses the same 5-second duration when the sample starts at zero', () => {
    const url = new URL(
      buildYouTubeEmbedUrl('dQw4w9WgXcQ', undefined, 'https://parabola.example'),
    );

    expect(url.searchParams.has('start')).toBe(false);
    expect(url.searchParams.get('end')).toBe('5');
  });
});
