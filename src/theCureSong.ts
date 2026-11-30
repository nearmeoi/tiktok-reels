import { buildSongEngine, SongConfig } from './lyricEngine';

// 38s excerpt of "the cure" (Olivia Rodrigo, BBC Radio 1 Live Lounge), cut at 3:39
// of the source so the whole "It's not enough" verse fits inside the clip.
// Line onsets cross-checked on LRCLIB + faster-whisper; word onsets from stable-ts
// forced alignment of the known text against public/the-cure.mp3 (a plain transcribe
// run stretches held notes over the words that follow). Segment ends are capped at
// 0.115s/letter + 0.2s so a held note does not type letter by letter.
// Verified by: python scripts/sync_audit.py src/theCureSong.ts lyrics/the-cure.txt lyrics/the-cure.words.txt
export const THECURE_DURATION_SEC = 38;
export const THECURE_FPS = 60;
export const THECURE_FRAMES = Math.round(THECURE_DURATION_SEC * THECURE_FPS); // 2280

// The "(I'm unraveled)" hook is a backing vocal absent from this live take, so it is
// typed as a dim trailing comment on the same row instead of a timed lyric.
export const THECURE_CONFIG: SongConfig = {
  audioFile: 'the-cure.mp3',
  durationSec: THECURE_DURATION_SEC,
  fps: THECURE_FPS,
  editorWidth: 2680,
  anchorTopInCode: 310,
  introEndSec: 0.1,
  outroStartSec: 37.2,
  ideMeta: {
    windowTitle: 'the-cure.lyric — OLIVIA RODRIGO',
    projectName: '▾ THE-CURE',
    files: [
      { name: 'the-cure.lyric', active: true },
      { name: 'poison.env' },
      { name: 'bloodstream.cfg' },
      { name: 'unraveled.log' },
    ],
    tabSecondary: 'poison.env',
    crumbs: ['olivia-rodrigo', 'the-cure', 'live-lounge'],
    terminal: {
      host: 'liv@the-cure',
      path: '~/the-cure (main*)',
      cmd: '$ play --track the-cure.mp3',
      infoLine: 'olivia rodrigo · 3:39–4:17',
      warnAtSec: 24.0,
      warnLine: 'good for me, i’m sure',
      doneAtSec: 36.2,
    },
  },
  // Rows 03..08 are the six lyric lines; each transition hands the caret over just
  // before the next line's first vowel.
  rowTransitions: [
    { fromRow: 2, toRow: 3, tMove: 4.70, glideDur: 0.18, toCol: 0 },
    { fromRow: 3, toRow: 4, tMove: 13.69, glideDur: 0.18, toCol: 0 },
    { fromRow: 4, toRow: 5, tMove: 20.31, glideDur: 0.18, toCol: 0 },
    { fromRow: 5, toRow: 6, tMove: 26.95, glideDur: 0.18, toCol: 0 },
    { fromRow: 6, toRow: 7, tMove: 32.65, glideDur: 0.18, toCol: 0 },
  ],
  popups: [],
  lines: [
    {
      ln: '01',
      scope: 's-cmt',
      pre: true,
      tabs: 0,
      segments: [{ text: '// the cure — olivia rodrigo', cls: 'cmt', a: -1, b: -1 }],
    },
    { ln: '02', spacer: true, tabs: 0, segments: [] },
    {
      ln: '03',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: "It's ", cls: 'pron', a: 0.3, b: 0.6 },
        { text: 'not ', cls: 'kw', a: 0.62, b: 0.94 },
        { text: 'enough', cls: 'fn', a: 1.2, b: 2.3 },
      ],
    },
    {
      ln: '04',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: 'All ', cls: 'kw', a: 4.75, b: 5.45 },
        { text: 'because ', cls: 'fn', a: 6.6, b: 7.2 },
        { text: 'my ', cls: 'pron', a: 7.44, b: 7.8 },
        { text: 'head ', cls: 'fn', a: 8.04, b: 8.44 },
        { text: 'is ', cls: 'kw', a: 8.62, b: 8.9 },
        { text: 'full ', cls: 'fn', a: 9.04, b: 9.34 },
        { text: 'of ', cls: 'kw', a: 9.38, b: 9.66 },
        { text: 'poison, ', cls: 'str', a: 9.82, b: 10.6 },
        { text: 'and ', cls: 'kw', a: 10.8, b: 11.02 },
        { text: 'my ', cls: 'pron', a: 11.04, b: 11.34 },
        { text: 'heart ', cls: 'fn', a: 11.36, b: 11.96 },
        { text: 'is ', cls: 'kw', a: 11.98, b: 12.32 },
        { text: 'full ', cls: 'fn', a: 12.34, b: 12.62 },
        { text: 'of ', cls: 'kw', a: 12.68, b: 13.06 },
        { text: 'doubt ', cls: 'str', a: 13.08, b: 13.72 },
        { text: "(I'm unraveled)", cls: 'cmt', a: 13.75, b: 14.15 },
      ],
    },
    {
      ln: '05',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: 'I ', cls: 'pron', a: 13.74, b: 14.26 },
        { text: 'got ', cls: 'fn', a: 14.3, b: 14.58 },
        { text: 'toxins ', cls: 'str', a: 14.6, b: 15.44 },
        { text: 'in ', cls: 'kw', a: 15.46, b: 15.98 },
        { text: 'my ', cls: 'pron', a: 16.0, b: 16.34 },
        { text: 'bloodstream ', cls: 'fn', a: 16.36, b: 16.96 },
        { text: 'you ', cls: 'pron', a: 16.98, b: 17.6 },
        { text: 'tried ', cls: 'fn', a: 17.62, b: 17.86 },
        { text: 'so ', cls: 'kw', a: 17.88, b: 18.32 },
        { text: 'hard ', cls: 'fn', a: 18.34, b: 18.74 },
        { text: 'to ', cls: 'kw', a: 18.76, b: 19.26 },
        { text: 'suck ', cls: 'fn', a: 19.28, b: 19.54 },
        { text: 'out ', cls: 'str', a: 19.56, b: 20.34 },
        { text: "(I'm unraveled)", cls: 'cmt', a: 20.4, b: 20.8 },
      ],
    },
    {
      ln: '06',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: 'And ', cls: 'kw', a: 20.36, b: 21.0 },
        { text: 'it ', cls: 'pron', a: 21.02, b: 21.26 },
        { text: 'feels ', cls: 'fn', a: 21.28, b: 21.84 },
        { text: 'like ', cls: 'kw', a: 21.86, b: 22.36 },
        { text: 'medication, ', cls: 'str', a: 22.38, b: 23.5 },
        { text: 'and ', cls: 'kw', a: 24.05, b: 24.32 },
        { text: "it's ", cls: 'pron', a: 24.34, b: 24.76 },
        { text: 'good ', cls: 'fn', a: 24.78, b: 25.04 },
        { text: 'for ', cls: 'kw', a: 25.06, b: 25.56 },
        { text: 'me, ', cls: 'str', a: 25.58, b: 26.36 },
        { text: "I'm ", cls: 'pron', a: 26.1, b: 26.56 },
        { text: 'sure ', cls: 'fn', a: 26.58, b: 27.0 },
        { text: "(I'm unraveled)", cls: 'cmt', a: 27.02, b: 27.42 },
      ],
    },
    {
      ln: '07',
      scope: 's-v2',
      verse: 'chorus',
      tabs: 0,
      segments: [
        { text: 'But ', cls: 'kw', a: 27.0, b: 27.3 },
        { text: 'it ', cls: 'pron', a: 27.32, b: 27.66 },
        { text: "don't ", cls: 'kw', a: 27.68, b: 27.9 },
        { text: 'matter ', cls: 'fn', a: 27.92, b: 28.76 },
        { text: 'how ', cls: 'kw', a: 28.78, b: 29.4 },
        { text: 'your ', cls: 'pron', a: 29.42, b: 29.78 },
        { text: 'love ', cls: 'fn', a: 29.8, b: 30.18 },
        { text: 'feels ', cls: 'fn', a: 30.2, b: 30.68 },
        { text: 'anymore ', cls: 'str', a: 30.7, b: 31.66 },
        { text: "(I'm unraveled)", cls: 'cmt', a: 31.7, b: 32.1 },
      ],
    },
    {
      ln: '08',
      scope: 's-v2',
      verse: 'chorus',
      tabs: 0,
      segments: [
        { text: "It'll ", cls: 'pron', a: 32.7, b: 33.08 },
        { text: 'never ', cls: 'fn', a: 33.1, b: 33.53 },
        { text: 'be ', cls: 'kw', a: 33.55, b: 34.02 },
        { text: 'the ', cls: 'kw', a: 34.05, b: 34.38 },
        { text: 'cure', cls: 'str', a: 34.4, b: 35.3 },
      ],
    },
  ],
};

export const theCureEngine = buildSongEngine(THECURE_CONFIG);
