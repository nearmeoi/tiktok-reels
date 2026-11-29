import React from 'react';

// Side view of a Honda Beat scooter with its rider, traced from the pixel reference
// and snapped to the night palette. Same bit size as pixelFont: one div per colour,
// every pixel a box-shadow copy, so the sprite stays crisp at any scale.
const ROWS: readonly string[] = [
  '....................o.............wl',
  '..................ooyo............lls',
  '................oyyyyyyo..........sds',
  '................ooyookoo...........wlw',
  '................oooookwwk.........wlggg',
  '................oooookwwk........slddddgg',
  '................oooookkkk.....kkkkkggdgkg',
  '.................ssssskkk.sssskkkkkddddlw',
  '................sssslssssssssskkkkkdddgww',
  '................lllllssssssssskkkkkddgorddg',
  '...............sllllllssssssss....gdgdryodgg',
  '.....g........ssllllllssss.........gdgkryyrdg',
  '...gggggssw...slllllllss...........ggggddoyyrl',
  '...gggggllllllllllllllssw..........ggdkdkdooslw',
  '...gggglgggglllsllllllssllw........ggdkkkkoooss',
  '....gwslgdkddggsllllllssslgw.......ggdgggyyyoog',
  '....ggslgryggdkdglllssssllll.......gdddgysssgor',
  '.....ldlsgroyyggdgggggggggggg.....ggdkdrrsssog',
  '...gggddglslryywyggggggggggggg....gddgrrrrordgls',
  '.gggdgdssldlsllllssyllgddggggg....gddggdggdggglllg',
  '.ggkkds.sslgdssggyllolllgggggg....gkdgdggdddddddgggg',
  'ggddgwgggggddkllgggyrrlggggggg.....kdgggkgkddkgggggg',
  '.gggggggdddggdgdggggrrrggggggg....gddggggdgddggggg',
  '.gggggddggdddgdgdggggllgdggdddddddgdkgggkkgddkdddgg',
  'gg.ggddg..gddddkkkdgglssgggdddddddgdkdggdkdgg.sgddg',
  'g..gddgggggdgdddggkdddgggggdddddddddkdgdddgggg.sdddg',
  '..gggdgdgggdggddggggggglgddddggggdddkddddgddgglgsddg',
  '..gdggggggdgdggggggggggggggglllglgggddkdgggdggls.gkd',
  '..gkgggggggglgggdkdkkkddggggllllllllddkddgdddgl..gkd',
  '..gdddggggglllgggdddddkddddddgggggllgdddd.ggkdglgddg',
  '...gdddddgggslgggdddggdkdddddddkkkddklgddg.slgwsdddg',
  '...gdddkkkgddgdlsllgddggggggggggggggg.gddggss.wlgdd',
  '....gdggggdgdkg.sssg...................gddggllggddg',
  '.....ggdgggddg.....gg...................gddggggddg',
  '.......ggggg.......gg....................ggddddgg',
];

export const SPRITE_W = 52;
export const SPRITE_H = 35;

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
