import { buildSongEngine, SongConfig, SongEngine } from '../../src/lyricEngine';
import { LineDef, RowTransition, SegmentDef, TokenClass } from '../../src/lyricsData';

// The card is 2680px wide and its camera stops at `editorWidth - 360`, so a row
// longer than ~50 characters disappears under the card's right edge unchanged.
export const BUDGET = 50;

// The engine pans a row at a steady rate from its first glyph to its last, so a row
// that lasts longer than this lets the camera run ahead of the typing. Keep rows
// near the reference's 2-3s.
export const MAX_SEC = 3.0;
// A row may only be cut on a breath: cut inside a word chain and the camera leaves
// while that word is still being typed.
const BREATH = 0.2;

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

// Greedy fill up to the width and time budgets, then cut at the longest pause inside
// the window (a sheet comma wins) instead of wherever the counters ran out.
function pack(words: readonly Word[], budget: number, maxSec: number): Word[][] {
  const groups: Word[][] = [];
  let i = 0;
  while (i < words.length) {
    let end = i + 1;
    let cut = i + 1;
    let best = -1;
    let stopped = false;
    while (end < words.length) {
      if (width(dress(words.slice(i, end + 1), 'object')) > budget) {
        stopped = true;
        break;
      }
      end++;
      const gap = end < words.length ? words[end].a - words[end - 1].b : Infinity;
      const score = words[end - 1].comma ? Infinity : gap;
      if (score > best) {
        best = score;
        cut = end;
      }
      if (words[end - 1].b - words[i].a > maxSec) {
        stopped = true;
        break;
      }
    }
    // everything left fits, or there is no real breath: cut at the counter limit
    if (!stopped || best < BREATH) cut = end;
    groups.push(words.slice(i, cut));
    i = cut;
  }
  return groups;
}

// A row the sheet already wrote as code (the-nights) must render untouched, so the
// dresser only takes rows that are plain words.
const isAuthored = (def: LineDef) => def.segments.some((s) => s.cls === 'p' || s.cls === 'br');

// `cmt` segments are the sheet's notes (a backing vocal that is not in this take),
// not lyrics: leaving them in makes the row type after the camera has moved on.
function split(def: LineDef): Word[] {
  const words: Word[] = [];
  def.segments.forEach((s) => {
    if (s.cls === 'cmt') return;
    const raw = s.text.trim();
    const text = raw.replace(/[,;.]+$/, '');
    if (text) words.push({ text, cls: s.cls, a: s.a, b: s.b, comma: raw.length > text.length });
  });
  return words;
}

export function dressEngine(engine: SongEngine, budget = BUDGET, maxSec = MAX_SEC): SongEngine {
  const { config } = engine;
  const lines: LineDef[] = [];
  // old row -> the rows it became, so the sheet's transitions can be remapped
  const chunksOf: number[][] = [];
  const firstA: number[] = [];
  const lastB: number[] = [];

  config.lines.forEach((def, oldIdx) => {
    const words = split(def);
    if (def.pre || def.spacer || isAuthored(def) || words.length === 0) {
      chunksOf[oldIdx] = [lines.length];
      firstA[lines.length] = words.length ? words[0].a : 0;
      lastB[lines.length] = words.length ? words[words.length - 1].b : 0;
      lines.push(def);
      return;
    }

    const groups = pack(words, budget, maxSec);
    chunksOf[oldIdx] = groups.map((g, gi) => {
      const shape = SHAPES[lines.length % SHAPES.length];
      // one indent for a continuation, not a staircase: it is the same lyric line
      const tabs = def.tabs + (gi > 0 ? 1 : 0);
      const segs: SegmentDef[] = tabs > 0 ? [seg('    '.repeat(tabs), 'p', g[0].a)] : [];
      segs.push(...dress(g, shape));
      lines.push({ ...def, tabs, segments: segs });
      firstA[lines.length - 1] = g[0].a;
      lastB[lines.length - 1] = g[g.length - 1].b;
      return lines.length - 1;
    });
  });

  const transitions: RowTransition[] = [];
  // A split row gets its own caret+camera glide, timed like a lyric row change: just
  // before the next chunk's first glyph, but never while this one is still typing.
  chunksOf.forEach((rows) => {
    for (let k = 1; k < rows.length; k++) {
      transitions.push({
        fromRow: rows[k - 1],
        toRow: rows[k],
        tMove: Math.max(0, firstA[rows[k]] - 0.22, lastB[rows[k - 1]] + 0.02),
        glideDur: 0.18,
        toCol: 0,
      });
    }
  });
  config.rowTransitions.forEach((tr) => {
    const from = chunksOf[tr.fromRow] ?? [tr.fromRow];
    const to = chunksOf[tr.toRow] ?? [tr.toRow];
    const fromRow = from[from.length - 1];
    // A row the dresser left alone keeps the sheet's timing byte for byte; only a
    // row it split can push its last glyph past the transition.
    const split = (chunksOf[tr.fromRow] ?? []).length > 1;
    transitions.push({
      fromRow,
      toRow: to[0],
      tMove: split ? Math.max(tr.tMove, lastB[fromRow] + 0.02) : tr.tMove,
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
