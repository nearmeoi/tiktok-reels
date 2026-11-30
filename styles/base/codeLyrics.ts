import { buildSongEngine, SongConfig, SongEngine } from '../../src/lyricEngine';
import { LineDef, RowTransition, SegmentDef, TokenClass } from '../../src/lyricsData';

// The card is 2680px wide and its camera stops at `editorWidth - 360`, so a row
// longer than ~50 characters disappears under the card's right edge unchanged.
const BUDGET = 50;

// Shapes cycle so the block reads like a file: a call, an assignment, then a call
// with an object argument.
const SHAPES = ['call', 'assign', 'object'] as const;
type Shape = (typeof SHAPES)[number];

type Word = {
  readonly text: string;
  readonly cls: TokenClass;
  readonly a: number;
  readonly b: number;
  // the sheet ended this word with a comma, so it is where the line naturally breaks
  readonly comma: boolean;
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
// `a` is when the glyph lands, `b` when it finishes: punctuation rides the word it
// introduces so it never types ahead of the lyric.
const seg = (text: string, cls: TokenClass, a: number, b = a + 0.02): SegmentDef => ({ text, cls, a, b });

function dress(words: readonly Word[], shape: Shape): SegmentDef[] {
  const [head, ...rest] = words;
  const out: SegmentDef[] = [seg(head.text, head.cls, head.a, head.b)];
  if (rest.length === 0) return [...out, seg(',', 'p', head.b)];

  if (shape === 'assign') out.push(seg(' = ', 'p', rest[0].a));
  else if (shape === 'object') out.push(seg('({ ', 'br', rest[0].a));
  else out.push(seg('(', 'br', rest[0].a));

  rest.forEach((w, i) => {
    const dot = i > 0 && i % 3 !== 0;
    if (i > 0) out.push(seg(dot ? '.' : ', ', 'p', w.a));
    out.push(seg(dot ? cap(w.text) : w.text, w.cls, w.a, w.b));
  });

  const end = rest[rest.length - 1].b;
  if (shape === 'assign') out.push(seg(';', 'p', end));
  else if (shape === 'object') out.push(seg(' });', 'br', end));
  else out.push(seg('),', 'br', end));
  return out;
}

const width = (segs: readonly SegmentDef[]) => segs.reduce((n, s) => n + s.text.length, 0);

// A row the sheet already wrote as code (the-nights) must render untouched, so the
// dresser only takes rows that are plain words.
const isAuthored = (def: LineDef) => def.segments.some((s) => s.cls === 'p' || s.cls === 'br');

function split(def: LineDef): { words: Word[]; tail: SegmentDef[] } {
  const words: Word[] = [];
  const tail: SegmentDef[] = [];
  def.segments.forEach((s) => {
    if (s.cls === 'cmt') return tail.push(s);
    const raw = s.text.trim();
    const text = raw.replace(/[,;.]+$/, '');
    if (text) words.push({ text, cls: s.cls, a: s.a, b: s.b, comma: raw.length > text.length });
  });
  return { words, tail };
}

export function dressEngine(engine: SongEngine): SongEngine {
  const { config } = engine;
  const lines: LineDef[] = [];
  // old row -> the rows it became, so the sheet's transitions can be remapped
  const chunksOf: number[][] = [];
  const firstA: number[] = [];
  const lastB: number[] = [];

  config.lines.forEach((def, oldIdx) => {
    const { words, tail } = split(def);
    if (def.pre || def.spacer || isAuthored(def) || words.length === 0) {
      chunksOf[oldIdx] = [lines.length];
      firstA[lines.length] = words.length ? words[0].a : 0;
      lastB[lines.length] = words.length ? words[words.length - 1].b : 0;
      lines.push(def);
      return;
    }

    // Break on the sheet's own commas where possible, so a split never cuts the
    // dotted chain in half; only an over-long phrase is broken word by word.
    const fits = (g: readonly Word[]) => width(dress(g, 'object')) <= BUDGET;
    const phrases: Word[][] = [];
    let phrase: Word[] = [];
    words.forEach((w) => {
      phrase.push(w);
      if (w.comma) {
        phrases.push(phrase);
        phrase = [];
      }
    });
    if (phrase.length) phrases.push(phrase);

    const groups: Word[][] = [];
    let cur: Word[] = [];
    phrases.forEach((ph) => {
      if (cur.length && !fits([...cur, ...ph])) {
        groups.push(cur);
        cur = [];
      }
      let rest = ph;
      while (!fits(rest)) {
        let n = 1;
        while (n < rest.length && fits(rest.slice(0, n + 1))) n++;
        groups.push(rest.slice(0, n));
        rest = rest.slice(n);
      }
      cur = [...cur, ...rest];
    });
    if (cur.length) groups.push(cur);

    chunksOf[oldIdx] = groups.map((g, gi) => {
      const shape = SHAPES[lines.length % SHAPES.length];
      const tabs = def.tabs + gi;
      const segs: SegmentDef[] = tabs > 0 ? [seg('    '.repeat(tabs), 'p', g[0].a)] : [];
      segs.push(...dress(g, shape));
      if (gi === groups.length - 1 && tail.length) {
        segs.push(seg(' ', 'p', tail[0].a), seg('// ', 'cmt', tail[0].a), ...tail);
      }
      lines.push({ ...def, tabs, segments: segs });
      firstA[lines.length - 1] = g[0].a;
      lastB[lines.length - 1] = g[g.length - 1].b;
      return lines.length - 1;
    });
  });

  const transitions: RowTransition[] = [];
  // A row that had to be split gets its own caret+camera glide, timed like a lyric
  // row change: just before the next chunk's first glyph.
  chunksOf.forEach((rows) => {
    for (let k = 1; k < rows.length; k++) {
      transitions.push({
        fromRow: rows[k - 1],
        toRow: rows[k],
        // land just before the next chunk's first glyph, but never while the
        // previous chunk is still typing.
        tMove: Math.max(0, firstA[rows[k]] - 0.22, lastB[rows[k - 1]] - 0.05),
        glideDur: 0.18,
        toCol: 0,
      });
    }
  });
  config.rowTransitions.forEach((tr) => {
    const from = chunksOf[tr.fromRow] ?? [tr.fromRow];
    const to = chunksOf[tr.toRow] ?? [tr.toRow];
    transitions.push({
      fromRow: from[from.length - 1],
      toRow: to[0],
      tMove: tr.tMove,
      glideDur: tr.glideDur,
      // an untouched row keeps the sheet's entry column (the-nights starts mid-line)
      toCol: to.length === 1 ? tr.toCol : 0,
    });
  });
  transitions.sort((a, b) => a.tMove - b.tMove);

  const next: SongConfig = {
    ...config,
    lines: lines.map((l, i) => ({ ...l, ln: String(i + 1).padStart(2, '0') })),
    rowTransitions: transitions,
  };
  const dressed = buildSongEngine(next);

  // A row past the card edge is clipped by overflow, silently. Fail loudly instead.
  for (const row of dressed.rows) {
    if (row.endX > next.editorWidth - 20) {
      throw new Error(`codeLyrics: row ${row.def.ln} is ${row.chars.length} chars, past the ${next.editorWidth}px card`);
    }
  }
  return dressed;
}
