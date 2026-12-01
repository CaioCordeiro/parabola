interface ScreenWakeLock {
  request(type: 'screen'): Promise<{ release: () => Promise<void> }>;
}

export class WebFeedbackService {
  private wakeLock: { release: () => Promise<void> } | null = null;

  vibrate(pattern: number | number[]): boolean {
    if (typeof navigator.vibrate !== 'function') return false;
    return navigator.vibrate(pattern);
  }

  async keepScreenAwake(): Promise<boolean> {
    const wakeLock = (navigator as Navigator & { wakeLock?: ScreenWakeLock }).wakeLock;
    if (!wakeLock) return false;
    this.wakeLock = await wakeLock.request('screen');
    return true;
  }

  async allowScreenSleep(): Promise<void> {
    const wakeLock = this.wakeLock;
    this.wakeLock = null;
    await wakeLock?.release();
  }
}
