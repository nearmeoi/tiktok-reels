import { buildSongEngine, SongConfig } from './lyricEngine';

// 30s excerpt of "mr. loverman" (ricky montgomery, sanGee cover), cut from 0:45.
export const MRLOVERMAN_DURATION_SEC = 30;
export const MRLOVERMAN_FPS = 60;
export const MRLOVERMAN_FRAMES = Math.round(MRLOVERMAN_DURATION_SEC * MRLOVERMAN_FPS); // 1800

// Word onsets measured with scripts/word_timings.py (faster-whisper medium.en) on
// public/mr-loverman.mp3, the exact file Remotion plays. Segment ends are capped so
// a word types at a readable speed instead of stretching across the singer's breath.
// Whisper heard "loverman" as one word; the split follows the letter count.
// Verified by: python scripts/sync_audit.py src/mrlovermanSong.ts lyrics/mr-loverman.txt lyrics/mr-loverman.words.txt
export const MRLOVERMAN_CONFIG: SongConfig = {
  audioFile: 'mr-loverman.mp3',
  durationSec: MRLOVERMAN_DURATION_SEC,
  fps: MRLOVERMAN_FPS,
  editorWidth: 2680,
  anchorTopInCode: 310,
  introEndSec: 0.1,
  outroStartSec: 29.4,
  ideMeta: {
    windowTitle: 'mr-loverman.lyric — RICKY MONTGOMERY',
    projectName: '▾ MR-LOVERMAN',
    files: [
      { name: 'mr-loverman.lyric', active: true },
      { name: 'nightDrive.mem' },
      { name: 'pixelSky.log' },
      { name: 'loverman.cfg' },
    ],
    tabSecondary: 'nightDrive.mem',
    crumbs: ['ricky-montgomery', 'mr-loverman', 'night-drive'],
    terminal: {
      host: 'ben@loverman',
      path: '~/night-drive (loop*)',
      cmd: '$ play --track mr-loverman.mp3',
      infoLine: 'pixel night drive · 30s loop',
      warnAtSec: 19.8,
      warnLine: 'headed straight for the floor',
      doneAtSec: 29.3,
    },
  },
  // Scenes read the active row from here: without these the cursor never leaves row 02.
  rowTransitions: [
    { fromRow: 2, toRow: 3, tMove: 4.75, glideDur: 0.22, toCol: 0 },
    { fromRow: 3, toRow: 4, tMove: 9.5, glideDur: 0.22, toCol: 0 },
    { fromRow: 4, toRow: 5, tMove: 15.85, glideDur: 0.22, toCol: 0 },
    { fromRow: 5, toRow: 6, tMove: 19.55, glideDur: 0.22, toCol: 0 },
    { fromRow: 6, toRow: 7, tMove: 25.05, glideDur: 0.22, toCol: 0 },
  ],
  popups: [],
  lines: [
    {
      ln: '01',
      scope: 's-cmt',
      pre: true,
      tabs: 0,
      segments: [{ text: '// mr. loverman — ricky montgomery', cls: 'cmt', a: -1, b: -1 }],
    },
    { ln: '02', spacer: true, tabs: 0, segments: [] },
    {
      ln: '03',
      scope: 's-v1',
      verse: 'chorus',
      tabs: 0,
      segments: [
        { text: "I'm ", cls: 'pron', a: 0.0, b: 0.54 },
        { text: 'Mr. ', cls: 'kw', a: 1.32, b: 1.86 },
        { text: 'Loverman,', cls: 'fn', a: 2.64, b: 3.62 },
      ],
    },
    {
      ln: '04',
      scope: 's-v1',
      verse: 'chorus',
      tabs: 0,
      segments: [
        { text: 'And ', cls: 'kw', a: 5.0, b: 5.66 },
        { text: 'I ', cls: 'pron', a: 6.34, b: 6.76 },
        { text: 'miss ', cls: 'fn', a: 6.84, b: 7.24 },
        { text: 'my ', cls: 'pron', a: 7.24, b: 7.78 },
        { text: 'lover, ', cls: 'fn', a: 7.92, b: 8.82 },
        { text: 'man', cls: 'kw', a: 8.9, b: 9.56 },
      ],
    },
    {
      ln: '05',
      scope: 's-v1',
      verse: 'chorus',
      tabs: 0,
      segments: [
        { text: "I'm ", cls: 'pron', a: 9.74, b: 10.28 },
        { text: 'Mr. ', cls: 'kw', a: 12.78, b: 13.32 },
        { text: 'Loverman,', cls: 'fn', a: 13.86, b: 15.12 },
      ],
    },
    {
      ln: '06',
      scope: 's-v1',
      verse: 'chorus',
      tabs: 0,
      segments: [
        { text: 'Oh, ', cls: 'kw', a: 16.08, b: 16.62 },
        { text: 'and ', cls: 'kw', a: 17.1, b: 17.76 },
        { text: 'I ', cls: 'pron', a: 17.76, b: 18.18 },
        { text: 'miss ', cls: 'fn', a: 18.38, b: 18.76 },
        { text: 'my ', cls: 'pron', a: 18.76, b: 19.28 },
        { text: 'lover', cls: 'fn', a: 19.28, b: 19.82 },
      ],
    },
    {
      ln: '07',
      scope: 's-v2',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: "I'm ", cls: 'pron', a: 19.82, b: 20.36 },
        { text: 'headed ', cls: 'fn', a: 21.12, b: 21.52 },
        { text: 'straight ', cls: 'fn', a: 21.52, b: 22.3 },
        { text: 'for ', cls: 'kw', a: 22.3, b: 22.96 },
        { text: 'the ', cls: 'kw', a: 23.02, b: 23.24 },
        { text: 'floor.', cls: 'fn', a: 23.24, b: 24.04 },
      ],
    },
    {
      ln: '08',
      scope: 's-v2',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: 'The ', cls: 'kw', a: 25.34, b: 26.0 },
        { text: 'alcohol ', cls: 'fn', a: 26.42, b: 27.18 },
        { text: 'served ', cls: 'fn', a: 27.18, b: 28.02 },
        { text: 'its ', cls: 'pron', a: 28.2, b: 28.86 },
        { text: 'tour.', cls: 'fn', a: 28.98, b: 29.7 },
      ],
    },
  ],
};

export const mrlovermanEngine = buildSongEngine(MRLOVERMAN_CONFIG);
