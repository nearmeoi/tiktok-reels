import { useEffect, useState } from 'react';
import { loadFont } from '@remotion/fonts';
import { staticFile, useDelayRender } from 'remotion';

// Roboto Mono (Apache-2.0), latin subset, variable 400-700 in one 33KB file.
export function useRobotoMono(): boolean {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender('Loading Roboto Mono'));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadFont({
      family: 'Roboto Mono',
      url: staticFile('RobotoMono-Latin.woff2'),
      weight: '400 700',
    })
      .then(() => {
        setLoaded(true);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
  }, [handle, continueRender, cancelRender]);

  return loaded;
}
