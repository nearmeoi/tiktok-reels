import React from 'react';
import { CenteredLyricScene } from '../../src/CenteredLyricScene';
import { useRoboto } from './useRoboto';
import './style.css';

// base = the shipped editor, restyled as a code block and set in Roboto.
export const BaseScene: React.FC<React.ComponentProps<typeof CenteredLyricScene>> = (props) => {
  useRoboto();
  return (
    <div className="v-base">
      <CenteredLyricScene {...props} />
    </div>
  );
};
