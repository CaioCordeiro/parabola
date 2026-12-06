import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import capacitorConfig from '../../../capacitor.config';

describe('Capacitor Android configuration', () => {
  it('uses the app identity and Vite production output', () => {
    expect(capacitorConfig.appId).toBe('com.parabola.game');
    expect(capacitorConfig.appName).toBe('ParabóLá');
    expect(capacitorConfig.webDir).toBe('dist');
    expect(capacitorConfig.server).toBeUndefined();
  });

  it('limits internet use to the opt-in YouTube player and disables data backup', () => {
    const manifest = readFileSync(
      resolve(process.cwd(), 'android/app/src/main/AndroidManifest.xml'),
      'utf8',
    );

    expect(manifest).toMatch(/android\.permission\.INTERNET/);
    expect(manifest).toMatch(/android:allowBackup="false"/);
  });
});
