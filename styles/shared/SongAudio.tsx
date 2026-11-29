import React from 'react';
import { Audio } from '@remotion/media';
import { interpolate, staticFile, useVideoConfig } from 'remotion';

export const SongAudio: React.FC<{ file: string }> = ({ file }) => {
  const { durationInFrames } = useVideoConfig();
  return (
    <Audio
      src={staticFile(file)}
      volume={(f) =>
        interpolate(f, [durationInFrames - 15, durationInFrames], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      }
    />
  );
};
