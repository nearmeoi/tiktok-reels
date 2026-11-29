import { useEffect, useState } from 'react';
import { loadFont } from '@remotion/fonts';
import { staticFile, useDelayRender } from 'remotion';

// SF Pro is Apple-licensed: keep it out of any public repo. Local render only.
const WEIGHTS: readonly (readonly [string, string])[] = [
  ['400', 'SF-Pro-Display-Regular.otf'],
  ['500', 'SF-Pro-Display-Medium.otf'],
  ['600', 'SF-Pro-Display-Semibold.otf'],
  ['700', 'SF-Pro-Display-Bold.otf'],
];

export function useAppleFont(): boolean {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender('Loading SF Pro Display'));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all(
      WEIGHTS.map(([weight, file]) =>
        loadFont({ family: 'SF Pro Display', url: staticFile(file), weight }),
      ),
    )
      .then(() => {
        setLoaded(true);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
  }, [handle, continueRender, cancelRender]);

  return loaded;
}
