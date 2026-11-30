import { buildSongEngine, SongConfig, SongEngine } from './lyricEngine';
import { DECEMBER_FPS, DECEMBER_FRAMES, decemberEngine } from './decemberSong';
import { THE_NIGHTS_FPS, THE_NIGHTS_FRAMES, theNightsEngine } from './theNightsSong';
import { MRLOVERMAN_FPS, MRLOVERMAN_FRAMES, mrlovermanEngine } from './mrlovermanSong';
import { ABOUTYOU_FPS, ABOUTYOU_FRAMES, aboutYouEngine } from './aboutYouSong';
import { THECURE_FPS, THECURE_FRAMES, theCureEngine } from './theCureSong';

export type SongChatMeta = {
  readonly contactName: string;
  readonly avatarLetter: string;
  readonly incomingRows?: readonly number[];
};

export type CustomSongPayload = {
  readonly id: string;
  readonly rev?: number;
  readonly title: string;
  readonly artist: string;
  readonly slug: string;
  readonly config: SongConfig;
  readonly plainLines: Readonly<Record<number, string>>;
  readonly chatMeta: SongChatMeta;
};

export type SongEntry = {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly slug: string;
  readonly engine: SongEngine;
  readonly fps: number;
  readonly frames: number;
  readonly plainLines: Readonly<Record<number, string>>;
  readonly chatMeta: SongChatMeta;
};

export type SongId = 'december' | 'the-nights' | 'mr-loverman' | 'about-you' | 'the-cure';

export const SONGS: Readonly<Record<SongId, SongEntry>> = {
  december: {
    id: 'december',
    title: 'december',
    artist: 'neck deep',
    slug: 'december',
    engine: decemberEngine,
    fps: DECEMBER_FPS,
    frames: DECEMBER_FRAMES,
    plainLines: {
      2: 'Or will I die in the cold?',
      3: 'Feeling blue and alone',
      4: "I wonder if you'll ever hear this song on your stereo",
      6: 'I hope you get your ballroom floor',
      7: 'Your perfect house with rose red doors',
      8: "I'm the last thing you'd remember",
      9: "It's been a long, lonely December",
    },
    chatMeta: {
      contactName: 'her',
      avatarLetter: 'h',
      incomingRows: [3, 6, 8],
    },
  },
  'the-nights': {
    id: 'the-nights',
    title: 'the nights',
    artist: 'avicii',
    slug: 'the-nights',
    engine: theNightsEngine,
    fps: THE_NIGHTS_FPS,
    frames: THE_NIGHTS_FRAMES,
    plainLines: {
      2: 'One day, my father, he told me',
      3: "Son, don't let it slip away",
      4: 'He took me in his arms, I heard him say',
      6: 'When you get older',
      7: 'Your wild heart will live for younger days',
      8: "Think of me if ever you're afraid",
    },
    chatMeta: {
      contactName: 'dad',
      avatarLetter: 'd',
      incomingRows: [3, 6, 7, 8],
    },
  },
  'mr-loverman': {
    id: 'mr-loverman',
    title: 'mr. loverman',
    artist: 'ricky montgomery',
    slug: 'mr-loverman',
    engine: mrlovermanEngine,
    fps: MRLOVERMAN_FPS,
    frames: MRLOVERMAN_FRAMES,
    plainLines: {
      2: "I'm headed straight for the floor.",
      3: 'The alcohol served its tour.',
      4: "And it's headed straight for my skin",
      5: 'Leaving me daft and dim',
      6: "I've got this shake in my legs",
    },
    chatMeta: {
      contactName: 'her',
      avatarLetter: 'h',
      incomingRows: [3, 5],
    },
  },
  'about-you': {
    id: 'about-you',
    title: 'about you',
    artist: 'the 1975',
    slug: 'about-you',
    engine: aboutYouEngine,
    fps: ABOUTYOU_FPS,
    frames: ABOUTYOU_FRAMES,
    plainLines: {
      2: 'I know a place',
      3: "It's somewhere I go when I need to remember your face",
    },
    chatMeta: {
      contactName: 'her',
      avatarLetter: 'h',
      incomingRows: [3],
    },
  },
  'the-cure': {
    id: 'the-cure',
    title: 'the cure',
    artist: 'olivia rodrigo',
    slug: 'the-cure',
    engine: theCureEngine,
    fps: THECURE_FPS,
    frames: THECURE_FRAMES,
    plainLines: {
      2: "It's not enough",
      3: 'All because my head is full of poison, and my heart is full of doubt',
      4: 'I got toxins in my bloodstream you tried so hard to suck out',
      5: "And it feels like medication, and it's good for me, I'm sure",
      6: "But it don't matter how your love feels anymore",
      7: "It'll never be the cure",
    },
    chatMeta: {
      contactName: 'her',
      avatarLetter: 'h',
      incomingRows: [2, 3, 4, 5, 6, 7],
    },
  },
};

export const SONG_IDS = Object.keys(SONGS) as SongId[];

const CUSTOM_CACHE = new Map<string, SongEntry>();

export function getSong(songId?: SongId): SongEntry {
  return (songId && SONGS[songId]) || SONGS.december;
}

export function resolveSong(songId?: SongId, customSong?: CustomSongPayload): SongEntry {
  if (!customSong) {
    return getSong(songId);
  }
  const cacheKey = `${customSong.id}:${customSong.rev ?? 0}:${customSong.config.durationSec}`;
  const hit = CUSTOM_CACHE.get(cacheKey);
  if (hit) return hit;

  const engine = buildSongEngine(customSong.config);
  const fps = customSong.config.fps || 60;
  const frames = Math.max(60, Math.round(customSong.config.durationSec * fps));
  const entry: SongEntry = {
    id: customSong.id,
    title: customSong.title,
    artist: customSong.artist,
    slug: customSong.slug,
    engine,
    fps,
    frames,
    plainLines: customSong.plainLines,
    chatMeta: customSong.chatMeta,
  };
  CUSTOM_CACHE.set(cacheKey, entry);
  return entry;
}
