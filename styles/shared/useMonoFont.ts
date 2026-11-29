import { useEffect, useState } from 'react';
import { loadFont } from '@remotion/fonts';
import { staticFile, useDelayRender } from 'remotion';

// Shared font gate for scenes that do not reuse CenteredLyricScene.
export function useMonoFont() {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender('Loading JetBrainsMono'));

  useEffect(() => {
    Promise.all([
      loadFont({ family: 'JetBrainsMono', url: staticFile('JetBrainsMono-Regular.ttf'), weight: '400' }),
      loadFont({ family: 'JetBrainsMono', url: staticFile('JetBrainsMono-Bold.ttf'), weight: '700' }),
    ])
      .then(() => continueRender(handle))
      .catch((err) => cancelRender(err));
  }, [handle, continueRender, cancelRender]);
}
