import { CustomSongPayload, resolveSong, SongId } from '../../src/songRegistry';
import { buildPlainRows, PlainRow } from '../shared/plainLyrics';

export type ChatRow = PlainRow & { readonly fromHer: boolean };

const CACHE = new Map<string, readonly ChatRow[]>();

// Builds plain-lyric chat rows aligned to the song engine's word timings,
// tagging incoming (left, grey) vs outgoing (right, blue) rows from songRegistry.
export function getChatRows(songId?: SongId, customSong?: CustomSongPayload): readonly ChatRow[] {
  const song = resolveSong(songId, customSong);
  const key = customSong ? `${song.id}:${customSong.rev ?? 0}` : song.id;
  const cached = CACHE.get(key);
  if (cached) return cached;

  const incoming = new Set(song.chatMeta.incomingRows ?? []);
  const rows = buildPlainRows(song.engine.rows, song.plainLines).map((row) => ({
    ...row,
    fromHer: incoming.has(row.rowIdx),
  }));
  CACHE.set(key, rows);
  return rows;
}

export const DECEMBER_CHAT = getChatRows('december');
