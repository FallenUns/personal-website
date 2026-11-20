import { describe, expect, it } from 'vitest';
import { canRun3D } from './gates';
import { deskObjects } from './objects';
import { decide } from './probe';

const ok = { webgl2: true, reducedMotion: false, saveData: false };

describe('gates', () => {
  it('passes when every gate passes', () => expect(canRun3D(ok)).toBe(true));
  it.each([
    ['no WebGL2', { ...ok, webgl2: false }],
    ['reduced motion', { ...ok, reducedMotion: true }],
    ['data saving', { ...ok, saveData: true }],
  ])('fails on %s', (_name, env) => expect(canRun3D(env)).toBe(false));
});

describe('probe', () => {
  const frames = (fps: number, ms = 1500) => Array.from({ length: Math.floor((ms / 1000) * fps) + 1 }, (_, i) => (i * 1000) / fps);
  it('keeps the scene at 31 frames per second', () => expect(decide(frames(31))).toBe('keep'));
  it('falls back to the still at 29', () => expect(decide(frames(29))).toBe('still'));
  it('falls back when nothing drew', () => expect(decide([])).toBe('still'));
});

describe('object table', () => {
  it('has six objects, each with a place in the frame', () => {
    expect(deskObjects).toHaveLength(6);
    for (const o of deskObjects) {
      const { x, y, w, h } = o.hotspot;
      expect(w, `${o.id}: run capture mode to fill its hotspot`).toBeGreaterThan(0);
      expect(h).toBeGreaterThan(0);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(100);
      expect(y + h).toBeLessThanOrEqual(100);
    }
  });
});
