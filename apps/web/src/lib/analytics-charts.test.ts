import { describe, expect, it } from 'vitest';
import { linePath, pieArcs, polylinePoints, scaleLinear } from './analytics-charts';

describe('analytics-charts', () => {
  it('maps values linearly', () => {
    const scale = scaleLinear([0, 10], [0, 100]);
    expect(scale(5)).toBe(50);
  });

  it('builds a polyline path', () => {
    const pts = [
      { visit: 0, value: 501 },
      { visit: 1, value: 441 },
      { visit: 2, value: 40 },
    ];
    const path = linePath(pts, 320, 140);
    expect(path.startsWith('M')).toBe(true);
    expect(path.includes('L')).toBe(true);
    expect(polylinePoints(pts, 320, 140).split(' ').length).toBe(3);
  });

  it('builds pie arcs from slices', () => {
    const arcs = pieArcs(
      [
        { playerId: 'a', name: 'A', pct: 67, value: 2, color: '#fff' },
        { playerId: 'b', name: 'B', pct: 33, value: 1, color: '#000' },
      ],
      60,
      60,
      50,
    );
    expect(arcs).toHaveLength(2);
    expect(arcs[0]?.d.startsWith('M')).toBe(true);
  });
});
