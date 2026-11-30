import React from 'react';
import { CenteredLyricScene } from '../src/CenteredLyricScene';
import { CustomSongPayload, SongId } from '../src/songRegistry';
import { IMessageScene } from './imessage/IMessageScene';
import { PixelDriveScene } from './pixeldrive/PixelDriveScene';
import { Watermark } from './shared/Watermark';

export type StyleVariant = 'base' | 'imessage' | 'pixeldrive';

export type StylePreviewProps = {
  readonly variant: StyleVariant;
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
  readonly fadeOutAudio?: boolean;
};

// Every style gets the handle: one place to wire it, no per-scene edits.
export const StylePreview: React.FC<StylePreviewProps> = ({
  variant,
  songId = 'december',
  customSong,
  fadeOutAudio = true,
}) => (
  <>
    {variant === 'imessage' ? (
      <IMessageScene songId={songId} customSong={customSong} />
    ) : variant === 'pixeldrive' ? (
      <PixelDriveScene songId={songId} customSong={customSong} />
    ) : (
      <div className="v-base">
        <CenteredLyricScene fadeOutAudio={fadeOutAudio} songId={songId} customSong={customSong} />
      </div>
    )}
    <Watermark pixel={variant === 'pixeldrive'} />
  </>
);
