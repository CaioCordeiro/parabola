import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebFeedbackService } from './WebFeedbackService';

describe('WebFeedbackService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requests vibration when the browser supports it', () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate });
    const feedback = new WebFeedbackService();

    expect(feedback.vibrate([80, 40, 80])).toBe(true);
    expect(vibrate).toHaveBeenCalledWith([80, 40, 80]);
  });

  it('does not prevent play when vibration or wake lock is unavailable', async () => {
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: undefined });
    const feedback = new WebFeedbackService();

    expect(feedback.vibrate(50)).toBe(false);
    await expect(feedback.keepScreenAwake()).resolves.toBe(false);
  });

  it('releases the screen wake lock when requested', async () => {
    const release = vi.fn().mockResolvedValue(undefined);
    const request = vi.fn().mockResolvedValue({ release });
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: { request },
    });
    const feedback = new WebFeedbackService();

    await expect(feedback.keepScreenAwake()).resolves.toBe(true);
    await feedback.allowScreenSleep();

    expect(request).toHaveBeenCalledWith('screen');
    expect(release).toHaveBeenCalledOnce();
  });
});
