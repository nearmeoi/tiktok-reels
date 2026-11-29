import { EngineChar, EngineRow } from '../../src/lyricEngine';

export type WrapLine = {
  readonly rowIdx: number;
  readonly chars: readonly EngineChar[];
  readonly top: number;
};

export type LyricLayout = {
  readonly lines: readonly WrapLine[];
  readonly rowTop: readonly number[];
};

// Splits each editor row into display lines, preferring to break on a space.
export function buildLayout(
  rows: readonly EngineRow[],
  maxChars: number,
  lineH: number,
  gap: number,
  trimIndent = false,
): LyricLayout {
  const lines: WrapLine[] = [];
  const rowTop: number[] = [];
  let y = 0;

  rows.forEach((row) => {
    rowTop[row.rowIdx] = y;
    if (row.chars.length === 0) {
      y += Math.round(gap * 0.6);
      return;
    }
    let i = 0;
    if (trimIndent) {
      while (i < row.chars.length && row.chars[i].ch === ' ') i++;
    }
    while (i < row.chars.length) {
      let end = Math.min(row.chars.length, i + maxChars);
      if (end < row.chars.length) {
        let sp = -1;
        for (let k = end; k > i + Math.floor(maxChars * 0.55); k--) {
          if (row.chars[k - 1].ch === ' ') {
            sp = k;
            break;
          }
        }
        if (sp > i) {
          end = sp;
        } else {
          // No space in the window: run to the next one so a word never splits.
          const limit = Math.min(row.chars.length, end + Math.ceil(maxChars * 0.7));
          for (let k = end + 1; k <= limit; k++) {
            if (row.chars[k - 1].ch === ' ') {
              end = k;
              break;
            }
          }
        }
      }
      lines.push({ rowIdx: row.rowIdx, chars: row.chars.slice(i, end), top: y });
      y += lineH;
      i = end;
    }
    y += gap;
  });

  return { lines, rowTop };
}

// Same critically-damped 480Hz integration the engine uses, but against this
// layout's row heights. Precomputed because Remotion renders frames out of order.
export function buildScrollTrack(
  rowTop: readonly number[],
  activeRowAt: (t: number) => number,
  anchor: number,
  fps: number,
  durationSec: number,
): readonly number[] {
  const total = Math.ceil(durationSec * fps) + 2;
  const sub = 8;
  const dt = 1 / (fps * sub);
  const omega = 7.2;
  const targetAt = (t: number) => (rowTop[activeRowAt(t)] ?? 0) - anchor;

  let p = targetAt(0);
  let v = 0;
  const out: number[] = [];

  for (let f = 0; f < total; f++) {
    out.push(p);
    for (let k = 0; k < sub; k++) {
      const t = (f + (k + 0.5) / sub) / fps;
      const acc = omega * omega * (targetAt(t) - p) - 2 * omega * v;
      v += acc * dt;
      p += v * dt;
    }
  }
  return out;
}

export const charOpacity = (t: number, tAppear: number) =>
  t < tAppear ? 0 : Math.min(1, Math.max(0.35, (t - tAppear) / 0.045));

export const blinkOpacity = (t: number, typing: boolean) =>
  typing ? 1 : 0.12 + 0.88 * (0.5 + 0.5 * Math.cos((t - 0.15) * 8.4));

export const clock = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
