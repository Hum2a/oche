import { describe, expect, it } from 'vitest';
import { CreateSessionInput, PatchSessionInput, SessionStatus } from '../schema.js';

describe('SessionStatus', () => {
  it('accepts known values', () => {
    expect(SessionStatus.parse('active')).toBe('active');
    expect(SessionStatus.parse('completed')).toBe('completed');
  });
  it('rejects unknown values', () => {
    expect(() => SessionStatus.parse('paused')).toThrow();
  });
});

describe('CreateSessionInput', () => {
  it('requires at least one player', () => {
    const r = CreateSessionInput.safeParse({ title: 'x', players: [] });
    expect(r.success).toBe(false);
  });
  it('rejects unknown keys (strict)', () => {
    const r = CreateSessionInput.safeParse({ title: 'x', players: [{ name: 'A' }], rogue: 1 });
    expect(r.success).toBe(false);
  });
  it('defaults status to active and player score to 0', () => {
    const r = CreateSessionInput.parse({ title: 'x', players: [{ name: 'A' }] });
    expect(r.status).toBe('active');
    expect(r.players[0]!.score).toBe(0);
  });
  it('caps players at 12', () => {
    const players = Array.from({ length: 13 }, (_, i) => ({ name: `P${i}` }));
    expect(CreateSessionInput.safeParse({ title: 'x', players }).success).toBe(false);
  });
});

describe('PatchSessionInput', () => {
  it('rejects an empty patch', () => {
    expect(PatchSessionInput.safeParse({}).success).toBe(false);
  });
  it('requires delta or set on a score change', () => {
    expect(PatchSessionInput.safeParse({ scores: [{ playerId: crypto.randomUUID() }] }).success).toBe(false);
  });
  it('accepts a valid score delta', () => {
    expect(
      PatchSessionInput.safeParse({ scores: [{ playerId: crypto.randomUUID(), delta: 20 }] }).success,
    ).toBe(true);
  });
  it('accepts media attachment fields', () => {
    expect(
      PatchSessionInput.safeParse({
        videoUrl: 'videos/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.mp4',
        videoPoster: 'photos/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.avif',
      }).success,
    ).toBe(true);
  });
});
