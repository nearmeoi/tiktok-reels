import React from 'react';
import { Composition } from 'remotion';
import { StylePreview, StyleVariant } from './StylePreview';
import { DECEMBER_FPS, DECEMBER_FRAMES } from '../src/decemberSong';
import { CustomSongPayload, resolveSong, SongId } from '../src/songRegistry';

const STYLES: readonly { id: string; variant: StyleVariant; songId?: SongId }[] = [
  { id: 'StyleBase', variant: 'base' },
  { id: 'StyleDiff', variant: 'diff' },
  { id: 'StyleTui', variant: 'tui' },
  { id: 'StyleCrt', variant: 'crt' },
  { id: 'StyleLine', variant: 'line' },
  { id: 'StyleMono', variant: 'mono' },
  { id: 'StyleFlat', variant: 'flat' },
  { id: 'StyleHalo', variant: 'halo' },
  { id: 'StyleTuiLine', variant: 'tuiline' },
  { id: 'StyleLineCrt', variant: 'linecrt' },
  { id: 'StyleFlatType', variant: 'flattype' },
  { id: 'StyleChat', variant: 'chat' },
  { id: 'StyleTerm', variant: 'term' },
  { id: 'StyleIMessage', variant: 'imessage' },
  { id: 'StylePixelDrive', variant: 'pixeldrive', songId: 'mr-loverman' },
];

export const StyleRoot: React.FC = () => (
  <>
    {STYLES.map((s) => (
      <Composition
        key={s.id}
        id={s.id}
        component={StylePreview}
        durationInFrames={DECEMBER_FRAMES}
        fps={DECEMBER_FPS}
        width={1080}
        height={1920}
        defaultProps={{
          variant: s.variant,
          songId: (s.songId ?? 'december') as SongId,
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
    ))}
  </>
);
