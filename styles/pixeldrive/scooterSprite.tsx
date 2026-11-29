import React from 'react';

// Side view of a Honda Beat scooter, traced from the pixel reference and snapped to
// the night palette. Same bit size idea as pixelFont: one div per colour, every
// pixel a box-shadow copy, so the sprite stays crisp at any scale.
const ROWS: readonly string[] = [
  '...................................................................ll',
  '..................................................................slls',
  '..................................................................ggsd',
  '..................................................................ddgd',
  '.................................................................gdddk',
  '..................................................................gkkgg',
  '......................................................................dg',
  '....................................................................gggg',
  '...................................................................gggddgg',
  '..................................................................ggggddgggg',
  '................................................................ggdgdkdggggdg',
  '..............................................................ggdgggkkgdkgkddg',
  '.............................................................gdgdgdkdgggdggkdd',
  '.............................................................gkdkkkkggddkgggkg',
  '..............................................................gggdgddkkgkkdslg',
  '.................................................................gdddgddkkllgg',
  '.................................................................gdddddgdg',
  '..................................................................kddkdkkgggggggg',
  '..................................................................gdddddooookgdkgg',
  '..................................................................gdddkdryyyorkddgdg',
  '...................................................................gkgggddoygyodkdggg',
  '...................................................................gggddddkoyyyorkkggg',
  '...................................................................gddkkgdkkroygyorkdgg',
  '......gggggdggg....................................................gdggssddkkrooygyodkkg',
  '......dggkgggggglsgg................................................gdsllgggkkrooygyorkdg',
  '......gggggdgggllgdggllllgggg.......................................gdlsdddddkkdoooygslkg',
  '......gddggggdglllggglllgdgggggggggg........gggg...................ggklgkkkkkdkkdooooswsl',
  '......ggrkkggggkdgggggggggsllgggldddggggggggddddgg.................gdkgkkkkkkkkkkroooos.ls',
  '......grsslkkllggdggggggggllssslllglgggggggglslslgg.................gkggdkkkkkkkgoooooossd',
  '.......slw.sllddgkkkkgggggggllssslsslsssllslslsslldg................gdgdgggggggoyooooooogd',
  '.......wdo.wsllogggdkkkkddgggglsslsssslsssslslslslldg...............gdgkdddddgoww.wyoooord',
  '........grssssgggyyggggdkkkddgdgglllsslslslsslslslsggg..............gkgdkdddggywslsswwyoorg',
  '.........gdgsslgddroyyygggdkkkkkddgglgsssslsslslslsggg.............ggdddkddggoww..ssls.orgg',
  '..........gdglsslddgrryyyyggggdkkkkkddgdggglglllllslgkg............ggdkkkkdgooossssswyrgg',
  '.........ggdkgglsslddroyyyygyyggddkkkkkkdddddgdggggggdg............ggkgkkkgorrroylsyorkgg',
  '......gg.gggdkggggswldgoyooygyyyygggggkkkkkkkkkdkdkddkg............dgkggdgorrrrroyrrkkgldgg',
  '.....gddglsggkkkdgglwsgdryyyggssyyyyggggdddkkkkkkkkkkg............gddkgggrrrrrrrrorkkdlsslgdgg',
  '....gddgkllgkkgggkdgglssgdryyggllswyygggggdgdddddddkkg............ggkdgggrdddddgrdkdgggglsslgdg',
  '...gkggkkdkkkg....gdkdglwggdgggsllsssyyggggggdkdddddg.............gdkddgoddddgrrdkggdddddgglsggdg',
  '..gdggkkdkkdg......ggdkdgg.sgddgyslllggyoggllggdddddg.............gkkddogddgrggdkkdddddddddddgggdg',
  '.gdrrkkkkkgg...gggggggkkkksssllddoyygrrrgygdssgggdkg...............gkdgrddrrggdgkkdddddddddkddddddg',
  'gdkrkkddkg..ggddgdgddkkkgkklslllgdgoyyrrrgoldlslggdg...............ddkrgrggggdkggkddddkkkgggggggggg',
  'ggggdgdkg..gdggggggggggdkkdldlllgggdgoorrrdgsgdslgdkg..............ddkgrggggdddggkkdkkkkkdkgg',
  '...ggdkg.ggdgggdkdddggdgdkkggkllggggggrrrrrggggklgdddg............gddkdgggggdggkggkkdgggggggddg',
  '..ggdkg.gdgggdkkddddkdddggdkkdkdgggggggddrrrddggdggdkg............gddkdggggdwgkkdggdddkkkddgggdd',
  '..ggkg.gkggdkddddkkdggdkdggdkggkdgggggdglggordddddgdkd............gddkddggdswkkkdggkkdddddkdddggg',
  '.ggkg.gdggdkddkgg..ggkdddddddkgdkkgggggglssssldddddddkg...........dddkkdggdwlkddkdgkddddddddkdggkg',
  'gdkg..gdgdkdkgg.....ggkdgkdgdkkkkkkdgggggllssssddddddkggg.........kddkkdggllkgddkkggsg...ggdddddgdg',
  'ddg...kddkdkk......gggkkkgddgdkkkdgkddddgggglllgdddddkkddgggg....gddddkdgdskdgdkdkdgg......gkdddddg',
  'gg...gdgdkdkgggdgg.gdgddgddddkdggdgkkdddddgggggggggdkkddgggddddddkddddkddslkgdkdlldgglss...gdkdkdgdg',
  '.....gddkkkdgggggggkdgkg.gdkddgllddkkkddddggggggggggdddkggggggggdkddddkddgkddkdkslkdgglll..gdgkddddg',
  '.....ggglgkggdkdgggggdkg.gkdkkdlsssllgkggdddllgdddgdddkdggggggggkdgdddkddgkgdddgdkdkggkgggggg.gdkgdg',
  '....gdgssslddgggkdgdggkkggdgggglgglslddgllgglsllllldkdgggggggglgddddddkddkddddgggggkdgdggggg..gdkddd',
  '....gdkgsssslgdgggdkkddgggggggdgggddgdkggggggllllgllggggggllllglgggggdkddkgdkkg.dggdkggkggdg..gkkkgd',
  '....gdddgglssslgddggggggddgggdgdgkkkdgddddggggglssllglglllllllllllggggkddkdddkggggdkkdggggg...gkkkdk',
  '....gdkkgddgllssslddkkgggggdgggdkkddkkkdkkddddddgglllllllgggggllllllgddkkkdkdddggdkdkkdlld.....kkdgd',
  '....ggdddggggggglsssllddglsldggddkdddkkddkkddkddddddggggllggggggglllllggkkdgddd.ggggkkdllgg...gddkdg',
  '.....gddkkdgggggggllssssldlsggggkddddkddkkkkdddkkddddddddddgggggglllllgdkgkdddg..gggdkkdkgggggdddddg',
  '.....gdddkkkkdggggggdllssldgggggddddddkggggkkdddddkkkddddddddddddddddddddgkddddg...gddddgggddddddddg',
  '......dddddkkgkkdgggggglsslkddgggddddkdggggddkddddddddddddddkkkkkkkkdkkdggddddgg...gdggdg...gkgdddg',
  '......gddgddkgkkkkkdgggdglldggslgdkkggyggkdddggkdddddddddddddddddkkkkdgg..gkkdddg..gdg.....gggddkkg',
  '......ggddgddkkkkkkgdkdkdddkkglswyygggkkkdggg...gggggggggggggggggggg.......kdddgdgggkg....gkggdddg',
  '.......gdddggdgddddkdddkkkkkdsslgggdgdgggg.................................gdkddgggddggggdgggddddg',
  '........gdddggggggggdggdddkdg...gggg.gg.....................................ddgdggggggddgggggddkg',
  '.........gddgddggggggddgdkg.........ggg.....................................gddddgggggggggggddkg',
  '...........ggddddgdggkgkgg..........ggd......................................ggkddddgggggdddddg',
  '.............gddddkkdkgg.............gg........................................gkkddgdgdddkkg',
  '...............ggggggg...............gg.........................................ggkkkkdkkkg',
];

export const SPRITE_W = 100;
export const SPRITE_H = 68;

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
