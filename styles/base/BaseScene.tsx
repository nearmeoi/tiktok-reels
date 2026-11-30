import React from 'react';
import { CenteredLyricScene } from '../../src/CenteredLyricScene';

// base = the shipped 3D Dark IDE scene, exactly as the the-nights render used it.
// Nothing is restyled here: the song's own sheet supplies the lyrics, the chrome
// comes from its ideMeta. A different song changes the words, not the design.
export const BaseScene: React.FC<Omit<React.ComponentProps<typeof CenteredLyricScene>, 'fadeOutAudio'> & {
  readonly fadeOutAudio?: boolean;
}> = ({ fadeOutAudio = true, ...props }) => (
  <CenteredLyricScene {...props} fadeOutAudio={fadeOutAudio} />
);
