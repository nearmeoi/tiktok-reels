import React from 'react';
import { Composition } from 'remotion';
import { LyricIdeScene } from './LyricIdeScene';
import { CenteredLyricScene } from './CenteredLyricScene';
import { DECEMBER_FPS, DECEMBER_FRAMES } from './decemberSong';
import { THE_NIGHTS_FPS, THE_NIGHTS_FRAMES } from './theNightsSong';
import { CustomSongPayload, resolveSong, SongId } from './songRegistry';
import { StylePreview, StyleVariant } from '../styles/StylePreview';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="LyricStudio"
        component={StylePreview}
        durationInFrames={DECEMBER_FRAMES}
        fps={DECEMBER_FPS}
        width={1080}
        height={1920}
        defaultProps={{
          variant: 'base' as StyleVariant,
          songId: 'december' as SongId,
          customSong: undefined as CustomSongPayload | undefined,
        }}
        calculateMetadata={({ props }) => {
          const song = resolveSong(props.songId, props.customSong);
          return {
            durationInFrames: song.frames,
            fps: song.fps,
          };
        }}
      />
      <Composition
        id="Preview10s"
        component={LyricIdeScene}
        durationInFrames={600}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={{ fadeOutAudio: true }}
      />
      <Composition
        id="FullLyric30s"
        component={LyricIdeScene}
        durationInFrames={1800}
        fps={60}
        width={1080}
        height={1920}
        defaultProps={{ fadeOutAudio: true }}
      />
      <Composition
        id="DecemberLyric"
        component={CenteredLyricScene}
        durationInFrames={DECEMBER_FRAMES}
        fps={DECEMBER_FPS}
        width={1080}
        height={1920}
        defaultProps={{ fadeOutAudio: true, songId: 'december' }}
      />
      <Composition
        id="TheNightsLyric"
        component={CenteredLyricScene}
        durationInFrames={THE_NIGHTS_FRAMES}
        fps={THE_NIGHTS_FPS}
        width={1080}
        height={1920}
        defaultProps={{ fadeOutAudio: true, songId: 'the-nights' }}
      />
    </>
  );
};
