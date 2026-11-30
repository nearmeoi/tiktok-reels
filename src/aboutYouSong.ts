import { buildSongEngine, SongConfig } from './lyricEngine';

// 24s excerpt of "about you" (the 1975), cut at 0:40 of the source: "I know a place"
// (0:44.7) and the whole line after it (0:54.5-1:04). Ends exactly where the next
// line starts, so nothing is chopped mid-word.
export const ABOUTYOU_DURATION_SEC = 24;
export const ABOUTYOU_FPS = 60;
export const ABOUTYOU_FRAMES = Math.round(ABOUTYOU_DURATION_SEC * ABOUTYOU_FPS); // 1440

// Line onsets are the LRCLIB timings for the album version (6 independent submissions
// agree within 0.05s: 0:44.67 / 0:54.53), minus the 0:40 cut. Word onsets inside each
// line come from faster-whisper medium.en run on 12s/13s windows of public/about-you.mp3,
// so a word cannot be pulled onto the wrong phrase. Segment ends are capped at
// 0.12s/letter + 0.3s so a held note does not type one word across four seconds.
// Verified by: python scripts/sync_audit.py src/aboutYouSong.ts lyrics/about-you.txt lyrics/about-you.words.txt
export const ABOUTYOU_CONFIG: SongConfig = {
  audioFile: 'about-you.mp3',
  durationSec: ABOUTYOU_DURATION_SEC,
  fps: ABOUTYOU_FPS,
  editorWidth: 2680,
  anchorTopInCode: 310,
  introEndSec: 0.1,
  outroStartSec: 23.4,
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
      infoLine: 'the 1975 · 0:40–1:04',
      warnAtSec: 15.0,
      warnLine: 'somewhere i go',
      doneAtSec: 22.4,
    },
  },
  // Scenes read the active row from here: without these the cursor never leaves row 02.
  rowTransitions: [{ fromRow: 2, toRow: 3, tMove: 14.25, glideDur: 0.22, toCol: 0 }],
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
        { text: 'I ', cls: 'pron', a: 4.67, b: 5.21 },
        { text: 'know ', cls: 'fn', a: 5.42, b: 6.32 },
        { text: 'a ', cls: 'kw', a: 9.56, b: 10.1 },
        { text: 'place', cls: 'fn', a: 10.1, b: 11.0 },
      ],
    },
    {
      ln: '04',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: "It's ", cls: 'pron', a: 14.53, b: 14.94 },
        { text: 'somewhere ', cls: 'fn', a: 14.94, b: 15.68 },
        { text: 'I ', cls: 'pron', a: 15.68, b: 16.2 },
        { text: 'go ', cls: 'fn', a: 16.2, b: 16.56 },
        { text: 'when ', cls: 'kw', a: 16.56, b: 17.14 },
        { text: 'I ', cls: 'pron', a: 17.14, b: 17.42 },
        { text: 'need ', cls: 'fn', a: 17.42, b: 18.0 },
        { text: 'to ', cls: 'kw', a: 18.0, b: 18.5 },
        { text: 'remember ', cls: 'fn', a: 18.5, b: 19.46 },
        { text: 'your ', cls: 'pron', a: 19.46, b: 20.36 },
        { text: 'face', cls: 'fn', a: 20.56, b: 21.34 },
      ],
    },
  ],
};

export const aboutYouEngine = buildSongEngine(ABOUTYOU_CONFIG);
