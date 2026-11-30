import React from 'react';
import { CenteredLyricScene } from '../src/CenteredLyricScene';
import { CustomSongPayload, SongId } from '../src/songRegistry';
import { FlatTypeScene } from './flattype/FlatTypeScene';
import { ChatScene } from './chat/ChatScene';
import { TermScene } from './term/TermScene';
import { IMessageScene } from './imessage/IMessageScene';
import { PixelDriveScene } from './pixeldrive/PixelDriveScene';
import { Watermark } from './shared/Watermark';
import './diff/style.css';
import './tui/style.css';
import './crt/style.css';
import './line/style.css';
import './mono/style.css';
import './flat/style.css';
import './halo/style.css';

type CssVariant =
  | 'base'
  | 'diff'
  | 'tui'
  | 'crt'
  | 'line'
  | 'mono'
  | 'flat'
  | 'halo'
  | 'tuiline'
  | 'linecrt';

export type StyleVariant = CssVariant | 'flattype' | 'chat' | 'term' | 'imessage' | 'pixeldrive';

const VARIANT_CLASS: Record<CssVariant, string> = {
  base: 'v-base',
  diff: 'v-diff',
  tui: 'v-tui',
  crt: 'v-crt',
  line: 'v-line',
  mono: 'v-mono',
  flat: 'v-flat',
  halo: 'v-halo',
  tuiline: 'v-tui v-line',
  linecrt: 'v-line v-crt',
};

export type StylePreviewProps = {
  readonly variant: StyleVariant;
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
  readonly fadeOutAudio?: boolean;
};

const StyleVariantScene: React.FC<StylePreviewProps> = ({
  variant,
  songId = 'december',
  customSong,
  fadeOutAudio = true,
}) => {
  if (variant === 'flattype') return <FlatTypeScene songId={songId} customSong={customSong} />;
  if (variant === 'chat') return <ChatScene songId={songId} customSong={customSong} />;
  if (variant === 'term') return <TermScene songId={songId} customSong={customSong} />;
  if (variant === 'imessage') return <IMessageScene songId={songId} customSong={customSong} />;
  if (variant === 'pixeldrive') return <PixelDriveScene songId={songId} customSong={customSong} />;

  return (
    <div className={VARIANT_CLASS[variant]}>
      <CenteredLyricScene fadeOutAudio={fadeOutAudio} songId={songId} customSong={customSong} />
    </div>
  );
};

// Every style gets the handle: one place to wire it, no per-scene edits.
export const StylePreview: React.FC<StylePreviewProps> = (props) => (
  <>
    <StyleVariantScene {...props} />
    <Watermark pixel={props.variant === 'pixeldrive'} />
  </>
);