export type TokenClass =
  | 'cmt'
  | 'kw'
  | 'fn'
  | 'pron'
  | 'str'
  | 'p'
  | 'br'
  | 'q';

export type SegmentDef = {
  readonly text: string;
  readonly cls: TokenClass;
  readonly a: number;
  readonly b: number;
  readonly wavyId?: 'callErr';
  readonly popupId?: 1 | 2;
  readonly pairChar?: string;
  readonly pairUntil?: number;
};

export type BadgeDef = {
  readonly text: string;
  readonly cls: 'err' | 'wait' | 'warn';
  readonly a: number;
  readonly b: number;
};

export type LineDef = {
  readonly ln: string;
  readonly scope?: 's-cmt' | 's-v1' | 's-v2';
  readonly verse?: string;
  readonly pre?: boolean;
  readonly spacer?: boolean;
  readonly tabs: number;
  readonly badge?: BadgeDef;
  readonly segments: readonly SegmentDef[];
};

export type RowTransition = {
  readonly fromRow: number;
  readonly toRow: number;
  readonly tMove: number;
  readonly glideDur: number;
  readonly toCol: number;
};

export const TOKEN_GLOW: Record<TokenClass, string> = {
  cmt: '#697399',
  kw: '#c792ea',
  fn: '#7dcfff',
  pron: '#f7768e',
  str: '#f0c674',
  p: '#b4bcd4',
  br: '#e5c07b',
  q: '#7fdbca',
};

// Exact JetBrains Mono advance width at 58px, letterSpacing 0px (0.60em * 58)
export const CHAR_W = 34.8;
export const FONT_SIZE = 58;
export const LINE_HEIGHT = 68;

// Editor geometry constants
export const EDITOR_W = 2560;
export const EDITOR_H = 1360;
export const WINDOWBAR_H = 44;
export const SIDEBAR_W = 250;
export const TABBAR_H = 52;
export const CRUMBS_H = 40;
export const STATUSBAR_H = 38;
export const TERMINAL_H = 216;
export const CODE_AREA_TOP = WINDOWBAR_H + TABBAR_H + CRUMBS_H; // 136
export const ROWS_PAD_TOP = 24;
export const ROW_H = 114;
export const SPACER_H = 74;
export const LN_W = 86;
export const SCOPE_TOTAL_W = 24; // 4px bar + 20px marginRight
export const TEXT_X0 = SIDEBAR_W + LN_W + SCOPE_TOTAL_W; // 360px
export const PERSPECTIVE = 1800;

// Single source of truth for synchronized Camera + Cursor line transitions
export const ROW_TRANSITIONS: readonly RowTransition[] = [
  { fromRow: 2, toRow: 3, tMove: 6.75, glideDur: 0.26, toCol: 4 },
  { fromRow: 3, toRow: 4, tMove: 11.70, glideDur: 0.26, toCol: 4 },
  { fromRow: 4, toRow: 5, tMove: 14.92, glideDur: 0.24, toCol: 8 },
  { fromRow: 5, toRow: 7, tMove: 22.65, glideDur: 0.30, toCol: 0 },
];

// Strictly 1 full lyric line = 1 editor row (100% real song lyrics)
export const LINES: readonly LineDef[] = [
  {
    ln: '01',
    scope: 's-cmt',
    pre: true,
    tabs: 0,
    segments: [{ text: '// what if i call — alex crichton', cls: 'cmt', a: -1, b: -1 }],
  },
  { ln: '02', spacer: true, tabs: 0, segments: [] },
  {
    ln: '03',
    scope: 's-v1',
    verse: 'verse 01',
    tabs: 0,
    badge: { text: '! ringing... no answer', cls: 'err', a: 4.90, b: 5.10 },
    segments: [
      { text: 'so', cls: 'kw', a: 2.98, b: 3.18 },
      { text: ',', cls: 'p', a: 3.19, b: 3.22 },
      { text: ' ', cls: 'p', a: 3.23, b: 3.26 },
      { text: 'what', cls: 'fn', a: 3.28, b: 3.50 },
      { text: 'If', cls: 'fn', a: 3.52, b: 3.72 },
      { text: '(', cls: 'br', a: 3.73, b: 3.77, pairChar: ')', pairUntil: 4.54 },
      { text: 'i', cls: 'pron', a: 3.86, b: 4.02, wavyId: 'callErr' },
      { text: '.', cls: 'p', a: 4.03, b: 4.07, wavyId: 'callErr' },
      { text: 'c', cls: 'fn', a: 4.08, b: 4.14, wavyId: 'callErr', popupId: 1 },
      { text: 'all', cls: 'fn', a: 4.18, b: 4.52, wavyId: 'callErr' },
      { text: ')', cls: 'br', a: 4.54, b: 4.60 },
      { text: '?', cls: 'q', a: 4.61, b: 4.68 },
    ],
  },
  {
    ln: '04',
    scope: 's-v1',
    verse: 'verse 01',
    tabs: 1,
    segments: [
      { text: '    ', cls: 'p', a: 6.75, b: 6.76 },
      { text: 'and', cls: 'kw', a: 7.48, b: 7.66 },
      { text: '.', cls: 'p', a: 7.67, b: 7.69 },
      { text: 'you', cls: 'pron', a: 7.70, b: 7.83 },
      { text: '.', cls: 'p', a: 7.84, b: 7.86 },
      { text: 'pick', cls: 'fn', a: 7.87, b: 8.18 },
      { text: 'Up', cls: 'fn', a: 8.20, b: 8.34 },
      { text: '(', cls: 'br', a: 8.35, b: 8.39, pairChar: ')', pairUntil: 8.45 },
      { text: '"', cls: 'str', a: 8.45, b: 8.47, pairChar: '")', pairUntil: 9.05 },
      { text: 'the ', cls: 'str', a: 8.48, b: 8.59 },
      { text: 'phone', cls: 'str', a: 8.60, b: 9.04 },
      { text: '"', cls: 'str', a: 9.05, b: 9.07, pairChar: ')', pairUntil: 9.08 },
      { text: ')', cls: 'br', a: 9.08, b: 9.12 },
      { text: '?', cls: 'q', a: 9.13, b: 9.18 },
    ],
  },
  {
    ln: '05',
    scope: 's-v1',
    verse: 'verse 01',
    tabs: 1,
    segments: [
      { text: '    ', cls: 'p', a: 11.70, b: 11.71 },
      { text: 'and', cls: 'kw', a: 12.45, b: 12.72 },
      { text: '.', cls: 'p', a: 12.73, b: 12.76 },
      { text: 'i', cls: 'pron', a: 12.77, b: 12.85 },
      { text: '.', cls: 'p', a: 12.86, b: 12.88 },
      { text: 'use', cls: 'fn', a: 12.89, b: 13.06 },
      { text: '(', cls: 'br', a: 13.07, b: 13.10, pairChar: ')', pairUntil: 13.11 },
      { text: '"', cls: 'str', a: 13.11, b: 13.13, pairChar: '")', pairUntil: 14.32 },
      { text: 'this ', cls: 'str', a: 13.14, b: 13.31 },
      { text: 'holiday', cls: 'str', a: 13.32, b: 14.31 },
      { text: '"', cls: 'str', a: 14.32, b: 14.36, pairChar: ')', pairUntil: 14.38 },
      { text: ')', cls: 'br', a: 14.38, b: 14.45 },
    ],
  },
  {
    ln: '06',
    scope: 's-v1',
    verse: 'verse 01',
    tabs: 2,
    segments: [
      { text: '        ', cls: 'p', a: 14.92, b: 14.93 },
      { text: '.', cls: 'p', a: 15.45, b: 15.49 },
      { text: 'toMake', cls: 'fn', a: 15.50, b: 16.16 },
      { text: '(', cls: 'br', a: 16.17, b: 16.20, pairChar: ')', pairUntil: 17.52 },
      { text: 'my', cls: 'pron', a: 16.21, b: 16.58 },
      { text: '.', cls: 'p', a: 16.59, b: 16.65 },
      { text: 'way', cls: 'fn', a: 16.68, b: 17.36 },
      { text: ', ', cls: 'p', a: 17.38, b: 17.50 },
      { text: '"', cls: 'str', a: 17.52, b: 17.54, pairChar: '")', pairUntil: 18.42 },
      { text: 'to ', cls: 'str', a: 17.55, b: 17.63 },
      { text: 'your ', cls: 'str', a: 17.64, b: 17.71 },
      { text: 'ghost', cls: 'str', a: 17.72, b: 18.41 },
      { text: '"', cls: 'str', a: 18.42, b: 18.46, pairChar: ')', pairUntil: 18.48 },
      { text: ')', cls: 'br', a: 18.48, b: 18.55 },
    ],
  },
  { ln: '07', spacer: true, tabs: 0, segments: [] },
  {
    ln: '08',
    scope: 's-v2',
    verse: 'verse 02',
    tabs: 0,
    segments: [
      { text: 'you', cls: 'pron', a: 23.65, b: 23.85 },
      { text: '.', cls: 'p', a: 23.86, b: 23.88 },
      { text: 'walk', cls: 'fn', a: 23.89, b: 24.12, popupId: 2 },
      { text: 'edIn', cls: 'fn', a: 24.14, b: 24.45 },
      { text: '(', cls: 'br', a: 24.46, b: 24.48, pairChar: ')', pairUntil: 24.49 },
      { text: '"', cls: 'str', a: 24.49, b: 24.51, pairChar: '")', pairUntil: 25.26 },
      { text: 'the ', cls: 'str', a: 24.52, b: 24.60 },
      { text: 'party', cls: 'str', a: 24.61, b: 25.25 },
      { text: '"', cls: 'str', a: 25.26, b: 25.29, pairChar: ')', pairUntil: 25.31 },
      { text: ')', cls: 'br', a: 25.31, b: 25.35 },
      { text: ', ', cls: 'p', a: 25.36, b: 25.55 },
      { text: 'your', cls: 'pron', a: 25.64, b: 26.06 },
      { text: '.', cls: 'p', a: 26.07, b: 26.10 },
      { text: 'coat', cls: 'fn', a: 26.12, b: 26.50 },
      { text: 'Was', cls: 'fn', a: 26.52, b: 26.78 },
      { text: '(', cls: 'br', a: 26.79, b: 26.82, pairChar: ')', pairUntil: 26.83 },
      { text: '"', cls: 'str', a: 26.83, b: 26.85, pairChar: '")', pairUntil: 27.56 },
      { text: 'untied', cls: 'str', a: 26.86, b: 27.55 },
      { text: '"', cls: 'str', a: 27.56, b: 27.60, pairChar: ')', pairUntil: 27.62 },
      { text: ')', cls: 'br', a: 27.62, b: 27.68 },
    ],
  },
];

export type ComputedChar = {
  readonly ch: string;
  readonly cls: TokenClass;
  readonly tAppear: number;
  readonly wavyId?: 'callErr';
  readonly popupId?: 1 | 2;
  readonly pairChar?: string;
  readonly pairUntil: number;
  readonly col: number;
};

export type ComputedRow = {
  readonly rowIdx: number;
  readonly def: LineDef;
  readonly height: number;
  readonly rowTopInCode: number;
  readonly centerYInEditor: number;
  readonly charCount: number;
  readonly endX: number;
  readonly popupAnchorX: number;
  readonly popupAnchorY: number;
  readonly chars: readonly ComputedChar[];
};

export const ROW_LAYOUT: readonly ComputedRow[] = (() => {
  let yInCode = ROWS_PAD_TOP;
  return LINES.map((def, rowIdx) => {
    const height = def.spacer ? SPACER_H : ROW_H;
    const rowTopInCode = yInCode;
    const centerYInEditor = CODE_AREA_TOP + rowTopInCode + height * 0.5;
    yInCode += height;

    const chars: ComputedChar[] = [];
    let col = 0;
    let popupAnchorX = TEXT_X0;
    const popupAnchorY = centerYInEditor + 38;

    def.segments.forEach((seg) => {
      const list = [...seg.text];
      const count = list.length || 1;
      list.forEach((ch, k) => {
        const tAppear = def.pre ? -1 : seg.a + ((seg.b - seg.a) * k) / count;
        if (seg.popupId && k === 0) {
          popupAnchorX = TEXT_X0 + col * CHAR_W - 55;
        }
        chars.push({
          ch,
          cls: seg.cls,
          tAppear,
          wavyId: seg.wavyId,
          popupId: seg.popupId,
          pairChar: k === list.length - 1 ? seg.pairChar : undefined,
          pairUntil: k === list.length - 1 ? seg.pairUntil ?? 0 : 0,
          col,
        });
        col++;
      });
    });

    return {
      rowIdx,
      def,
      height,
      rowTopInCode,
      centerYInEditor,
      charCount: col,
      endX: TEXT_X0 + col * CHAR_W,
      popupAnchorX,
      popupAnchorY,
      chars,
    };
  });
})();

export function activeRowAt(t: number): number {
  if (t < ROW_TRANSITIONS[0].tMove) return 2;
  if (t < ROW_TRANSITIONS[1].tMove) return 3;
  if (t < ROW_TRANSITIONS[2].tMove) return 4;
  if (t < ROW_TRANSITIONS[3].tMove) return 5;
  return 7;
}
