import React from 'react';

// Side view of a Honda Beat scooter with its rider: the bike is traced from the pixel
// reference, the rider is drawn a size larger so the person reads at phone size.
// Same bit size as pixelFont: one div per colour, every pixel a box-shadow copy.
const ROWS: readonly string[] = [
  '....................oooooo',
  '...................ooyyyyyo',
  '...................oyyyyyoo',
  '..................oyyyyokooo',
  '.................ooooyookwkkk',
  '.................ooooooowwwkk',
  '.................ooooookkwkkk',
  '..................oooookkkkkk......bg',
  '..................oooookkkkkk......ggg',
  '..................ooosssss..k......gdg',
  '.....................sssss..........ggb',
  '..................bbbbbbbbb........ggggg',
  '.................bbbbbbbbbbb......ggddddgg',
  '.................bbbbbbbbbbbb....ggdggdgkg',
  '................bbbbbbbbbbbbbb...ggdddddgb',
  '...............bbbbbbbbbbbbbbbb....gdddgbb',
  '...............bbbsssbbbbbbbbbb....gddgorddg',
  '................bbsssbbbbbbbbbbbbb.bdgdryodgg',
  '......b.........bbsssbbbbbbbbbbbbbbbkkkkryyrdg',
  '....ggggggbg.....bsssbbbbbbbbbbbbbbbkkkkddoyyrg',
  '....gggggggggggggssssbbbbbbbbbbbbbbbkkkkdkdooggg',
  '....gggggggggggggssssbbbbbbbbb..bbbbkkkkkkkooobg',
  '.....gggggdkddgggssssbbbbbbbbb.....bkkkkggbyyoog',
  '.....bggggryggdkdddddddddddddd......gbddgybggbor',
  '......gdgggrobyggddndddddddddd.....bgdkdrrggbog',
  '....gggddggggrybbddnnnnnnddddd.....bddgrrrrordggg',
  '..gggdgdgggdgggggggnnnnnnnnnnn.....gddggdggdggggggg',
  '..ggkkdb.bgggdggggynnnnnnnnnnnnn...bkdgdggdddddddgggg',
  '.ggddgggggggddkgggggyrrgnnnnnnnn....kdgggkgkddkgggggg',
  '..bggbgggdddggdgdggggrrrgggnnnnn...bddggggdgddggggg',
  '..gggggddggdddgdgdgggggggddnnnnn...gdkgggkkgddkdddgg',
  '.gg.ggddg..gddddkkkdggggggddnnnn...gdkdggdkdgb.bgddg',
  '.g..gddgggggdgdddggkdddgggggnnnnnggddkdgdddgggb.bdddg',
  '...gggdgdgggdggddgggggggggddnnnnngdddkddddgddgggggddg',
  '...gdggggggdgdgggggggggggggkkkkkkkgggddkdgggdgggg.gkd',
  '...gkggggggggggggdkdkkkddggkkkkkkkgggddkddgdddgg..gkd',
  '...bdddgggggggggggdddddkdddkkkkkkkggggdddd.ggkdgggddg',
  '....gdddddggggggggdddggdkdddddddkkkddkggddg.gggggdddg',
  '....gdddkkkgddgdgggggddgbggggggggggggb.gddgggg.gggdd',
  '.....gdggggdgdkg.gggg...................gddggggggddg',
  '......ggdgggddg.....gb...................gddggggddg',
  '........ggggg.......gb....................ggddddgg',
];

export const SPRITE_W = 54;
export const SPRITE_H = 42;

const COLORS: Readonly<Record<string, string>> = {
  k: '#0b0f14',
  d: '#242b34',
  g: '#3b444f',
  l: '#5a6572',
  s: '#9aa6b2',
  o: '#e8841a',
  y: '#ffb347',
  r: '#b3251c',
  w: '#e9f1f3',
  b: '#d9cdb4',
  n: '#3f5f7a',
};

const CACHE = new Map<string, string>();

function shadowFor(color: string, px: number): string {
  const key = `${color}|${px}`;
  const hit = CACHE.get(key);
  if (hit) return hit;
  const parts: string[] = [];
  ROWS.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === color) parts.push(`${x * px}px ${y * px}px 0 ${COLORS[color]}`);
    }
  });
  const out = parts.join(',');
  CACHE.set(key, out);
  return out;
}

export const ScooterSprite: React.FC<{ readonly px: number }> = ({ px }) => (
  <>
    {Object.keys(COLORS).map((c) => {
      const shadow = shadowFor(c, px);
      return shadow ? (
        <div
          key={c}
          style={{ position: 'absolute', left: 0, top: 0, width: px, height: px, boxShadow: shadow }}
        />
      ) : null;
    })}
  </>
);
