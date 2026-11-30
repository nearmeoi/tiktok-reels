import { buildSongEngine, SongConfig } from './lyricEngine';

// 22s excerpt of "about you" (the 1975), cut at 0:40 of the source: a held "I",
// then "I know a place" and the line that follows it.
export const ABOUTYOU_DURATION_SEC = 22;
export const ABOUTYOU_FPS = 60;
export const ABOUTYOU_FRAMES = Math.round(ABOUTYOU_DURATION_SEC * ABOUTYOU_FPS); // 1320

// Word onsets measured with scripts/word_timings.py (faster-whisper medium.en) on
// public/about-you.mp3, the exact file Remotion plays. Segment ends are capped at
// 0.12s/letter + 0.3s so a held note does not type one word across four seconds.
// Verified by: python scripts/sync_audit.py src/aboutYouSong.ts lyrics/about-you.txt lyrics/about-you.words.txt
export const ABOUTYOU_CONFIG: SongConfig = {
  audioFile: 'about-you.mp3',
  durationSec: ABOUTYOU_DURATION_SEC,
  fps: ABOUTYOU_FPS,
  editorWidth: 2680,
  anchorTopInCode: 310,
  introEndSec: 0.1,
  outroStartSec: 21.4,
  ideMeta: {
    windowTitle: 'about-you.lyric — THE 1975',
    projectName: '▾ ABOUT-YOU',
    files: [
      { name: 'about-you.lyric', active: true },
      { name: 'somewhere.mem' },
      { name: 'forty-sixty-two.clip' },
      { name: 'about-you.cfg' },
    ],
    tabSecondary: 'somewhere.mem',
    crumbs: ['the-1975', 'about-you', 'somewhere'],
    terminal: {
      host: 'ben@about-you',
      path: '~/about-you (loop*)',
      cmd: '$ play --track about-you.mp3',
      infoLine: 'the 1975 · 0:40–1:02',
      warnAtSec: 14.9,
      warnLine: 'somewhere i go',
      doneAtSec: 20.9,
    },
  },
  // Scenes read the active row from here: without these the cursor never leaves row 02.
  rowTransitions: [{ fromRow: 2, toRow: 3, tMove: 6.5, glideDur: 0.22, toCol: 0 }],
  popups: [],
  lines: [
    {
      ln: '01',
      scope: 's-cmt',
      pre: true,
      tabs: 0,
      segments: [{ text: '// about you — the 1975', cls: 'cmt', a: -1, b: -1 }],
    },
    { ln: '02', spacer: true, tabs: 0, segments: [] },
    {
      ln: '03',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: 'I ', cls: 'pron', a: 6.72, b: 7.14 },
        { text: 'know ', cls: 'fn', a: 8.12, b: 8.9 },
        { text: 'a ', cls: 'kw', a: 9.52, b: 9.94 },
        { text: 'place', cls: 'fn', a: 9.96, b: 10.82 },
      ],
    },
    {
      ln: '04',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: "It's ", cls: 'pron', a: 10.82, b: 11.6 },
        { text: 'somewhere ', cls: 'fn', a: 14.94, b: 15.66 },
        { text: 'I ', cls: 'pron', a: 15.68, b: 16.1 },
        { text: 'go ', cls: 'fn', a: 16.22, b: 16.5 },
        { text: 'when ', cls: 'kw', a: 16.52, b: 17.12 },
        { text: 'I ', cls: 'pron', a: 17.14, b: 17.4 },
        { text: 'need ', cls: 'fn', a: 17.42, b: 17.92 },
        { text: 'to ', cls: 'kw', a: 17.94, b: 18.48 },
        { text: 'remember ', cls: 'fn', a: 18.66, b: 19.4 },
        { text: 'your ', cls: 'pron', a: 19.42, b: 20.16 },
        { text: 'face', cls: 'fn', a: 20.18, b: 20.96 },
      ],
    },
  ],
};

export const aboutYouEngine = buildSongEngine(ABOUTYOU_CONFIG);
