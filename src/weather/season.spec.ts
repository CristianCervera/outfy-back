import { seasonFor } from './season.js';

describe('seasonFor', () => {
  it('uses meteorological seasons in the northern hemisphere', () => {
    expect(seasonFor(new Date(2026, 0, 15))).toBe('winter');
    expect(seasonFor(new Date(2026, 3, 15))).toBe('spring');
    expect(seasonFor(new Date(2026, 6, 15))).toBe('summer');
    expect(seasonFor(new Date(2026, 10, 30), 40.4)).toBe('autumn');
  });

  it('flips seasons in the southern hemisphere', () => {
    expect(seasonFor(new Date(2026, 0, 15), -34.6)).toBe('summer');
    expect(seasonFor(new Date(2026, 6, 15), -34.6)).toBe('winter');
  });
});
