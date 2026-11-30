import React from 'react';

// 5x7 bitmap glyphs drawn as box-shadow pixels: the reference frame's pixel type
// without shipping a font file, and every letter can animate on its own.
const GLYPHS: Record<string, string> = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#',
  B: '####./#...#/#...#/####./#...#/#...#/####.',
  C: '.###./#...#/#..../#..../#..../#...#/.###.',
  D: '###../#..#./#...#/#...#/#...#/#..#./###..',
  E: '#####/#..../#..../####./#..../#..../#####',
  F: '#####/#..../#..../####./#..../#..../#....',
  G: '.###./#...#/#..../#.###/#...#/#...#/.###.',
  H: '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  I: '#####/..#../..#../..#../..#../..#../#####',
  J: '..###/...#./...#./...#./...#./#..#./.##..',
  K: '#...#/#..#./#.#../##.../#.#../#..#./#...#',
  L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',
  N: '#...#/##..#/#.#.#/#.#.#/#..##/#...#/#...#',
  O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....',
  Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
  R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.',
  T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#',
  X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..',
  Z: '#####/....#/...#./..#../.#.../#..../#####',
  ' ': '...../...../...../...../...../...../.....',
  '.': '...../...../...../...../...../.##../.##..',
  ',': '...../...../...../...../.##../.##../.#...',
  "'": '..#../..#../...../...../...../...../.....',
  '?': '.###./#...#/....#/...#./..#../...../..#..',
  '!': '..#../..#../..#../..#../..#../...../..#..',
  '-': '...../...../...../#####/...../...../.....',
  '@': '.###./#...#/#.###/#.#.#/#.###/#..../.###.',
};

export const PX = 8; // one font pixel
export const CHAR_W = 6 * PX; // 5px glyph + 1px letter gap
export const CHAR_H = 7 * PX;

const NORMALIZE: Record<string, string> = { '\u2019': "'", '\u2018': "'", '\u2013': '-', '\u2014': '-' };

const SHADOWS = new Map<string, string>();

function shadowFor(raw: string, color: string): string {
  const ch = NORMALIZE[raw] ?? raw.toUpperCase();
  const key = `${ch}|${color}`;
  const hit = SHADOWS.get(key);
  if (hit) return hit;

  const rows = (GLYPHS[ch] ?? GLYPHS['?']).split('/');
  const parts: string[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '#') parts.push(`${x * PX}px ${y * PX}px 0 ${color}`);
    }
  });
  const out = parts.join(',');
  SHADOWS.set(key, out);
  return out;
}

export const PixelGlyph: React.FC<{
  readonly ch: string;
  readonly color: string;
  readonly style?: React.CSSProperties;
}> = ({ ch, color, style }) => (
  <div
    style={{
      position: 'absolute',
      width: PX,
      height: PX,
      boxShadow: shadowFor(ch, color),
      ...style,
    }}
  />
);
