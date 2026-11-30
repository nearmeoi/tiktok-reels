import React, { useMemo } from 'react';
import { CenteredLyricScene } from '../../src/CenteredLyricScene';
import { CustomSongPayload, resolveSong, SongId } from '../../src/songRegistry';
import { dressEngine } from './codeLyrics';

// base = the shipped 3D Dark IDE scene, with the lyric rows dressed as code first
// (`It's(not.Enough),`). The chrome, camera and timing all stay the scene's own;
// only the words change shape, and rows the sheet already wrote as code are left
// exactly as authored.
export const BaseScene: React.FC<{
  readonly fadeOutAudio?: boolean;
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
}> = ({ fadeOutAudio = true, songId, customSong }) => {
  const engine = useMemo(
    () => dressEngine(resolveSong(songId, customSong).engine),
    [songId, customSong],
  );
  return <CenteredLyricScene engine={engine} fadeOutAudio={fadeOutAudio} songId={songId} customSong={customSong} />;
};
