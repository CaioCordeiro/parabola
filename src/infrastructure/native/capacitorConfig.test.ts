import { describe, expect, it } from 'vitest';
import capacitorConfig from '../../../capacitor.config';

describe('Capacitor Android configuration', () => {
  it('uses the app identity and Vite production output', () => {
    expect(capacitorConfig.appId).toBe('com.parabola.game');
    expect(capacitorConfig.appName).toBe('ParabóLá');
    expect(capacitorConfig.webDir).toBe('dist');
    expect(capacitorConfig.server).toBeUndefined();
  });
});
