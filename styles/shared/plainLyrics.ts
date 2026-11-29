import { EngineRow } from '../../src/lyricEngine';

export type PlainChar = { readonly ch: string; readonly tAppear: number };

export type PlainRow = {
  readonly rowIdx: number;
  readonly chars: readonly PlainChar[];
  readonly firstSec: number;
  readonly lastSec: number;
};

const ALNUM = /[\p{L}\p{N}]/u;

// Word timings only exist on the code-formatted segments, so the plain lyric is
// aligned to them letter by letter: same words, same onsets, no code syntax.
export function buildPlainRows(
  rows: readonly EngineRow[],
  plainLines: Readonly<Record<number, string>>,
): PlainRow[] {
  const out: PlainRow[] = [];

  for (const row of rows) {
    const plain = plainLines[row.rowIdx];
    if (!plain) continue;

    const times: number[] = [];
    for (const seg of row.def.segments) {
      const chars = [...seg.text];
      const span = Math.max(0, seg.b - seg.a);
      chars.forEach((ch, i) => {
        if (ALNUM.test(ch)) times.push(seg.a + (span * (i + 0.5)) / chars.length);
      });
    }

    const plainLetters = [...plain].filter((c) => ALNUM.test(c)).length;
    if (times.length !== plainLetters) {
      console.warn(
        `plain lyric mismatch on row ${row.rowIdx}: ${times.length} timed letters vs ${plainLetters} typed`,
      );
    }

    let p = 0;
    let last = times[0] ?? row.firstVocalSec;
    const chars = [...plain].map((ch) => {
      if (ALNUM.test(ch)) {
        last = times[p] ?? last;
        p++;
      }
      return { ch, tAppear: last };
    });

    out.push({
      rowIdx: row.rowIdx,
      chars,
      firstSec: times[0] ?? row.firstVocalSec,
      lastSec: times[times.length - 1] ?? row.lastCharSec,
    });
  }

  return out;
}
