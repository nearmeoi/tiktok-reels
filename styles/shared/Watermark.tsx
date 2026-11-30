import React from 'react';
import { CHAR_H, CHAR_W, PixelGlyph } from '../pixeldrive/pixelFont';

// Handle shown on every render so a repost still points back to the account.
export const WATERMARK_HANDLE = '@nearmii.screen';

// 0.75 puts the handle on the same 6px bit grid as the pixeldrive sprite.
const PIXEL_SCALE = 0.75;
const PIXEL_TEXT = WATERMARK_HANDLE.toUpperCase();

const PixelHandle: React.FC = () => (
  <div style={{ width: PIXEL_TEXT.length * CHAR_W * PIXEL_SCALE, height: CHAR_H * PIXEL_SCALE }}>
    <div
      style={{
        position: 'relative',
        width: PIXEL_TEXT.length * CHAR_W,
        height: CHAR_H,
        transform: `scale(${PIXEL_SCALE})`,
        transformOrigin: 'left top',
        opacity: 0.6,
      }}
    >
      {[...PIXEL_TEXT].map((ch, i) => (
        <PixelGlyph key={i} ch={ch} color="#e9f1f3" style={{ left: i * CHAR_W, top: 0 }} />
      ))}
    </div>
  </div>
);

// Sits above TikTok's caption block and stays out of the lyric band. White with a
// hard shadow so it reads on both the dark scenes and the light ones.
export const Watermark: React.FC<{ readonly pixel?: boolean }> = ({ pixel = false }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 230,
      display: 'flex',
      justifyContent: 'center',
      pointerEvents: 'none',
      zIndex: 90,
    }}
  >
    {pixel ? (
      <PixelHandle />
    ) : (
      <span
        style={{
          padding: '8px 22px',
          borderRadius: 999,
          background: 'rgba(0, 0, 0, 0.32)',
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
          fontSize: 30,
          fontWeight: 600,
          letterSpacing: 4,
          color: 'rgba(255, 255, 255, 0.82)',
          textShadow: '0 1px 2px rgba(0, 0, 0, 0.6)',
        }}
      >
        {WATERMARK_HANDLE}
      </span>
    )}
  </div>
);
