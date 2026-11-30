import { EngineChar, EngineRow } from '../../src/lyricEngine';
import { TokenClass } from '../../src/lyricsData';

// Punctuation keeps the dim colour; the lyric words keep the colour the sheet gave them.
const PUNCT: TokenClass = 'p';
// Separator every few words: `All.Because.My.Head, is.Full...`. It gives the wrap
// somewhere to break and reads as an argument list.
const CHUNK = 4;
const TRAILING = ',;.';

// Dresses plain lyric rows as code: `I.Got.Toxins.In, my.Bloodstream(doubt),`.
// Rows that already carry authored punctuation (the-nights) are left exactly as written.
export function codeRows(rows: readonly EngineRow[]): readonly EngineRow[] {
  return rows.map((row) => {
    const src = row.chars;
    if (!src.length) return row;
    if (src.some((c) => c.cls === 'p' || c.cls === 'br')) return row;

    const words: Array<[number, number]> = [];
    let tail = -1;
    for (let i = 0; i < src.length; ) {
      while (i < src.length && src[i].ch === ' ') i++;
      const s = i;
      while (i < src.length && src[i].ch !== ' ') i++;
      if (i === s) break;
      if (tail < 0 && src[s].cls === 'cmt') tail = s;
      else if (tail < 0) words.push([s, i]);
    }
    if (words.length === 0) return row;

    const out: EngineChar[] = [];
    const add = (ch: string, cls: TokenClass, tAppear: number) => {
      out.push({ ch, cls, tAppear, pairUntil: 0, col: out.length });
    };
    // A word keeps its own time per character, so its letters fade in one by one.
    const word = (s: number, e: number, cap: boolean) => {
      for (let k = s; k < e; k++) {
        const c = src[k];
        const drop = k === e - 1 && TRAILING.includes(c.ch);
        if (drop) continue;
        add(cap && k === s ? c.ch.toUpperCase() : c.ch, c.cls, c.tAppear);
      }
    };

    words.forEach(([s, e], wi) => {
      const last = wi === words.length - 1;
      const first = src[s].tAppear;
      const end = src[e - 1].tAppear;
      if (wi === 0) word(s, e, false);
      else if (last && words.length > 2) {
        add('(', PUNCT, first);
        word(s, e, false);
        add(')', PUNCT, end);
      } else if (wi % CHUNK === 0) {
        add(',', PUNCT, first);
        add(' ', PUNCT, first);
        word(s, e, false);
      } else {
        add('.', PUNCT, first);
        word(s, e, true);
      }
    });
    if (words.length > 1) add(',', PUNCT, src[words[words.length - 1][1] - 1].tAppear);

    // A stage direction in the sheet is a comment, so it stops the chain.
    if (tail >= 0) {
      add(' ', PUNCT, src[tail].tAppear);
      add('/', PUNCT, src[tail].tAppear);
      add('/', PUNCT, src[tail].tAppear);
      add(' ', PUNCT, src[tail].tAppear);
      for (let k = tail; k < src.length; k++) out.push({ ...src[k], col: out.length });
    }

    return { ...row, chars: out };
  });
}

// The caret sits after the last character that has appeared. Inserted punctuation
// borrows its neighbour's time, so this stays locked to the typing.
export function typedCount(row: EngineRow, sec: number): number {
  const cs = row.chars;
  let n = 0;
  for (let i = 0; i < cs.length; i++) if (cs[i].tAppear <= sec) n = i + 1;
  return n;
}
