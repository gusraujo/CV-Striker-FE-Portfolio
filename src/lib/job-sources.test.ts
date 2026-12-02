import { describe, expect, it } from 'vitest';
import { getSourceMeta, JOB_SOURCE_META } from '@/lib/job-sources';

describe('getSourceMeta', () => {
  it('returns known sources by exact key', () => {
    expect(getSourceMeta('linkedin').label).toBe('LinkedIn');
    expect(getSourceMeta('gupy').label).toBe('Gupy');
    expect(getSourceMeta('greenhouse').label).toBe('Greenhouse');
    expect(getSourceMeta('ashby').label).toBe('Ashby');
    expect(getSourceMeta('lever').label).toBe('Lever');
    expect(getSourceMeta('himalayas').label).toBe('Himalayas');
  });

  it('normalizes casing', () => {
    expect(getSourceMeta('LinkedIn').label).toBe('LinkedIn');
    expect(getSourceMeta('GUPY').label).toBe('Gupy');
    expect(getSourceMeta('Greenhouse').label).toBe('Greenhouse');
  });

  it('strips dots and spaces', () => {
    expect(getSourceMeta('Vagas.com').label).toBe('Vagas.com');
    expect(getSourceMeta('Remote OK').label).toBe('RemoteOK');
  });

  it('falls back gracefully for unknown source, using input as label', () => {
    const meta = getSourceMeta('SomeUnknownBoard');
    expect(meta.label).toBe('SomeUnknownBoard');
    expect(meta.badge).toBeTruthy();
  });

  it('all known sources have required fields', () => {
    for (const [key, meta] of Object.entries(JOB_SOURCE_META)) {
      expect(meta.label, `${key}.label`).toBeTruthy();
      expect(meta.color, `${key}.color`).toMatch(/^#/);
      expect(meta.bg, `${key}.bg`).toMatch(/^#/);
      expect(meta.badge, `${key}.badge`).toBeTruthy();
    }
  });
});
