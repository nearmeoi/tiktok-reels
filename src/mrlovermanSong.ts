import { buildSongEngine, SongConfig } from './lyricEngine';

// 30s excerpt of "mr. loverman" (ricky montgomery, sanGee cover), cut at 1:05.55 of the
// source so the clip opens on "I'm headed straight for the floor".
export const MRLOVERMAN_DURATION_SEC = 30;
export const MRLOVERMAN_FPS = 60;
export const MRLOVERMAN_FRAMES = Math.round(MRLOVERMAN_DURATION_SEC * MRLOVERMAN_FPS); // 1800

// Word onsets measured with scripts/word_timings.py (faster-whisper medium.en) on
// public/mr-loverman.mp3, the exact file Remotion plays. Segment ends are capped at
// 0.12s/letter + 0.3s so a held note does not type one word across two seconds.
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
      warnAtSec: 17.0,
      warnLine: 'leaving me daft and dim',
      doneAtSec: 26.3,
    },
  },
  // Scenes read the active row from here: without these the cursor never leaves row 02.
  rowTransitions: [
    { fromRow: 2, toRow: 3, tMove: 4.9, glideDur: 0.22, toCol: 0 },
    { fromRow: 3, toRow: 4, tMove: 10.9, glideDur: 0.22, toCol: 0 },
    { fromRow: 4, toRow: 5, tMove: 16.85, glideDur: 0.22, toCol: 0 },
    { fromRow: 5, toRow: 6, tMove: 21.95, glideDur: 0.22, toCol: 0 },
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
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: "I'm ", cls: 'pron', a: 0.0, b: 0.56 },
        { text: 'headed ', cls: 'fn', a: 0.56, b: 0.98 },
        { text: 'straight ', cls: 'fn', a: 0.98, b: 1.76 },
        { text: 'for ', cls: 'kw', a: 1.76, b: 2.46 },
        { text: 'the ', cls: 'kw', a: 2.46, b: 2.68 },
        { text: 'floor.', cls: 'fn', a: 2.68, b: 3.46 },
      ],
    },
    {
      ln: '04',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: 'The ', cls: 'kw', a: 5.1, b: 5.88 },
        { text: 'alcohol ', cls: 'fn', a: 5.9, b: 6.66 },
        { text: 'served ', cls: 'fn', a: 6.66, b: 7.64 },
        { text: 'its ', cls: 'pron', a: 7.64, b: 8.42 },
        { text: 'tour.', cls: 'fn', a: 8.46, b: 9.36 },
      ],
    },
    {
      ln: '05',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: 'And ', cls: 'kw', a: 11.08, b: 11.52 },
        { text: "it's ", cls: 'pron', a: 11.52, b: 12.0 },
        { text: 'headed ', cls: 'fn', a: 12.0, b: 12.46 },
        { text: 'straight ', cls: 'fn', a: 12.46, b: 13.2 },
        { text: 'for ', cls: 'kw', a: 13.2, b: 13.72 },
        { text: 'my ', cls: 'pron', a: 13.72, b: 14.12 },
        { text: 'skin', cls: 'fn', a: 14.12, b: 14.9 },
      ],
    },
    {
      ln: '06',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: 'Leaving ', cls: 'fn', a: 17.04, b: 17.78 },
        { text: 'me ', cls: 'pron', a: 17.78, b: 18.44 },
        { text: 'daft ', cls: 'fn', a: 18.48, b: 19.38 },
        { text: 'and ', cls: 'kw', a: 20.24, b: 21.02 },
        { text: 'dim', cls: 'fn', a: 21.48, b: 22.12 },
      ],
    },
    {
      ln: '07',
      scope: 's-v1',
      verse: 'verse',
      tabs: 0,
      segments: [
        { text: "I've ", cls: 'pron', a: 22.12, b: 23.02 },
        { text: 'got ', cls: 'kw', a: 23.5, b: 23.74 },
        { text: 'this ', cls: 'kw', a: 23.74, b: 24.18 },
        { text: 'shake ', cls: 'fn', a: 24.18, b: 24.76 },
        { text: 'in ', cls: 'kw', a: 24.76, b: 25.12 },
        { text: 'my ', cls: 'pron', a: 25.12, b: 25.54 },
        { text: 'legs', cls: 'fn', a: 25.54, b: 26.32 },
      ],
    },
  ],
};

export const mrlovermanEngine = buildSongEngine(MRLOVERMAN_CONFIG);
