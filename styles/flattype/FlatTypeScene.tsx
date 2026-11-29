import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import '../../src/ideStyles.css';
import { CustomSongPayload, resolveSong, SongId } from '../../src/songRegistry';
import { blinkOpacity, buildLayout, buildScrollTrack, charOpacity, clock } from '../shared/lyricLayout';
import { SongAudio } from '../shared/SongAudio';
import { useMonoFont } from '../shared/useMonoFont';
import './style.css';

const MAX_CHARS = 24;
const LINE_H = 56;
const GAP = 36;
const ANCHOR = 880;
const PAD = 62;
const CHAR_W = 27.6;

// Flat typographic lyric page: no editor, no 3D, no camera. The active line is
// the only bright thing on screen; everything else is context.
export const FlatTypeScene: React.FC<{
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
}> = ({ songId, customSong }) => {
  useMonoFont();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const song = resolveSong(songId, customSong);
  const { engine } = song;
  const { config } = engine;
  const t = frame / fps;

  const { layout, scrollTrack } = useMemo(() => {
    const l = buildLayout(engine.rows, MAX_CHARS, LINE_H, GAP);
    const s = buildScrollTrack(l.rowTop, engine.activeRowAt, ANCHOR, config.fps, config.durationSec);
    return { layout: l, scrollTrack: s };
  }, [engine, config.fps, config.durationSec]);

  const actIdx = engine.activeRowAt(t);
  const caret = engine.getSmoothCaretState(t, actIdx);
  const scroll = scrollTrack[Math.min(scrollTrack.length - 1, Math.max(0, Math.round(frame)))] ?? 0;

  // Caret sits after the last revealed character of the active row.
  const actLines = layout.lines.filter((l) => l.rowIdx === actIdx);
  const total = actLines.reduce((a, l) => a + l.chars.length, 0);
  const caretIdx = Math.min(caret.visibleChars, total);
  let caretLeft = 0;
  let caretTop = 0;
  let acc = 0;
  for (const l of actLines) {
    if (caretIdx <= acc + l.chars.length) {
      caretLeft = (caretIdx - acc) * CHAR_W;
      caretTop = l.top;
      break;
    }
    acc += l.chars.length;
  }

  return (
    <AbsoluteFill className="ft-stage">
      <SongAudio file={config.audioFile} />

      <div className="ft-head">
        <span className="ft-track">
          {song.title} — {song.artist}
        </span>
        <span className="ft-time">
          {clock(t)} / {clock(config.durationSec)}
        </span>
      </div>

      <div className="ft-body">
        <div className="ft-scroll" style={{ transform: `translate3d(0, ${(-scroll).toFixed(2)}px, 0)` }}>
          {layout.lines.map((l, i) => {
            const isAct = l.rowIdx === actIdx && t >= config.introEndSec;
            const dist = Math.abs(l.rowIdx - actIdx);
            const op = isAct ? 1 : Math.max(0.05, 0.30 - dist * 0.075);
            return (
              <div
                key={i}
                className={`ft-line${isAct ? ' on' : ''}`}
                style={{ top: l.top, left: PAD, opacity: op }}
              >
                {l.chars.map((c, k) => (
                  <span key={k} className={`ch tk-${c.cls}`} style={{ opacity: charOpacity(t, c.tAppear) }}>
                    {c.ch}
                  </span>
                ))}
              </div>
            );
          })}

          <div
            className="ft-caret"
            style={{ left: PAD + caretLeft, top: caretTop + 8, opacity: blinkOpacity(t, caret.isTyping) }}
          />
        </div>
      </div>

      <div className="ft-foot">
        <span className="ft-note">pure lyric · {config.fps}fps</span>
        <div className="ft-progress">
          <div style={{ width: `${Math.min(100, (t / config.durationSec) * 100)}%` }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
