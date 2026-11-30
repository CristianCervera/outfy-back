import {
  colorName,
  harmony,
  hexToRgb,
  isNeutral,
  rgbToHex,
} from './color-utils.js';

describe('color-utils', () => {
  it('converts between hex and rgb', () => {
    expect(hexToRgb('#ff8000')).toEqual([255, 128, 0]);
    expect(rgbToHex([255, 128, 0])).toBe('#ff8000');
    expect(hexToRgb('#fff')).toEqual([255, 255, 255]);
  });

  it('names common colours in Spanish', () => {
    expect(colorName('#000000')).toBe('Negro');
    expect(colorName('#ffffff')).toBe('Blanco');
    expect(colorName('#1a2747')).toBe('Azul marino');
    expect(colorName('#c41e1e')).toBe('Rojo');
  });

  it('treats black, white, grey, navy and beige as neutrals', () => {
    for (const hex of ['#000000', '#ffffff', '#808080', '#1b2a4a', '#d8c3a0']) {
      expect(isNeutral(hex)).toBe(true);
    }
    expect(isNeutral('#e01b1b')).toBe(false);
  });

  it('scores neutrals high and clashing saturated hues low', () => {
    expect(harmony('#000000', '#e01b1b')).toBeGreaterThan(0.8);
    expect(harmony('#e01b1b', '#22c022')).toBeLessThan(
      harmony('#e01b1b', '#e0701b'),
    );
    expect(harmony('#e01b1b', '#1bc01b')).toBeLessThan(0.75);
  });
});
