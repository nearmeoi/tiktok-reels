import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CustomSongPayload, resolveSong, SongId } from '../../src/songRegistry';
import { PERSPECTIVE } from '../../src/lyricsData';
import { blinkOpacity, buildLayout, buildScrollTrack, charOpacity } from '../shared/lyricLayout';
import { SongAudio } from '../shared/SongAudio';
import { useRoboto } from './useRoboto';
import './style.css';

const MAX_CHARS = 34;
const LINE_H = 58;
const GAP = 22;
// The camera is zoomed past the card, so the active row is pinned to the card's
// middle (y 480); any other anchor slides the card's edge into shot.
const ANCHOR = 377;
const GUTTER = 78;
const FONT_PX = 36;
const CARD_CY = 480;

// Card is 968px wide where the old IDE was 1280, so the engine's scale is
// multiplied to keep the shot as tight (75px glyphs, ~21 characters in frame).
const ZOOM_MUL = 1.46;
// The frame is 386 card px wide; these keep the card's left/right edge outside it.
const PAN_MIN = 193;
const PAN_MAX = 775;
const PAN_LEAD = 24;
const PAN_FOLLOW = 0.88;

const CLS: Record<string, string> = {
  cmt: 'cb-cmt',
  pron: 'cb-pron',
  fn: 'cb-fn',
  kw: 'cb-kw',
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// base = one code block: header bar, line numbers, syntax-coloured lyrics, caret,
// shot as a close-up whose camera rides the caret as the line types.
export const BaseScene: React.FC<{
  readonly fadeOutAudio?: boolean;
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
}> = ({ songId, customSong }) => {
  const fontLoaded = useRoboto();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const song = resolveSong(songId, customSong);
  const { engine } = song;
  const { config } = engine;
  const t = frame / fps;

  const { layout, scrollTrack, offsets } = useMemo(() => {
    const l = buildLayout(engine.rows, MAX_CHARS, LINE_H, GAP, true);
    const s = buildScrollTrack(l.rowTop, engine.activeRowAt, ANCHOR, config.fps, config.durationSec);
    const seen: Record<number, number> = {};
    const o = l.lines.map((line) => {
      const start = seen[line.rowIdx] ?? 0;
      seen[line.rowIdx] = start + line.chars.length;
      return start;
    });
    return { layout: l, scrollTrack: s, offsets: o };
  }, [engine, config.fps, config.durationSec]);

  // Prefix widths in Roboto, so the camera aims at the caret itself instead of
  // guessing a mono grid. Frames only render once the font has loaded.
  const widths = useMemo(() => {
    if (!fontLoaded || typeof document === 'undefined') return null;
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return null;
    ctx.font = `400 ${FONT_PX}px Roboto`;
    return engine.rows.map((row) => {
      const out: number[] = [0];
      let s = '';
      for (const c of row.chars) {
        s += c.ch;
        out.push(ctx.measureText(s).width);
      }
      return out;
    });
  }, [engine, fontLoaded]);

  // Caret x in card pixels. A wrapped row restarts its x on the next display line,
  // so the prefix is measured from that line's first character.
  const caretXAt = (rowIdx: number, col: number): number => {
    const w = widths?.[rowIdx];
    // Fallback before the font is measured: a plain advance keeps the caret framed
    // rather than pinning the camera at its left stop.
    if (!w) return GUTTER + col * 17.9;
    const c = clamp(col, 0, w.length - 1);
    let lineOff = 0;
    for (let i = 0; i < layout.lines.length; i++) {
      const ln = layout.lines[i];
      if (ln.rowIdx !== rowIdx) continue;
      if (c >= offsets[i] && c <= offsets[i] + ln.chars.length) {
        lineOff = offsets[i];
        break;
      }
    }
    return GUTTER + (w[c] - w[Math.min(lineOff, w.length - 1)]);
  };

  const focusTargetAt = (sec: number): number => {
    const idx = engine.activeRowAt(sec);
    const caret = engine.getSmoothCaretState(sec, idx);
    const x = caretXAt(idx, caret.col);
    return clamp(GUTTER + (x - GUTTER) * PAN_FOLLOW + PAN_LEAD, PAN_MIN, PAN_MAX);
  };

  // The pan is sprung (same 480Hz critically-damped integration as the engine), so
  // a soft-wrap jump back to column 0 glides instead of snapping the card sideways.
  const panTrack = useMemo(() => {
    if (!widths) return null;
    const total = Math.ceil(config.durationSec * config.fps) + 2;
    const sub = 8;
    const dt = 1 / (config.fps * sub);
    const omega = 6.5;
    let p = focusTargetAt(0);
    let v = 0;
    const out: number[] = [];
    for (let f = 0; f < total; f++) {
      out.push(p);
      for (let k = 0; k < sub; k++) {
        const target = focusTargetAt((f + (k + 0.5) / sub) / config.fps);
        const acc = omega * omega * (target - p) - 2 * omega * v;
        v += acc * dt;
        p += v * dt;
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [widths, layout, config.fps, config.durationSec]);

  const actIdx = engine.activeRowAt(t);
  const caret = engine.getSmoothCaretState(t, actIdx);
  const scroll = scrollTrack[Math.min(scrollTrack.length - 1, Math.max(0, Math.round(frame)))] ?? 0;

  const cam = engine.getCameraAtFrame(frame);
  const zoom = cam.scale * ZOOM_MUL;
  const camZ = PERSPECTIVE * (1 - 1 / zoom);
  const followX = panTrack?.[Math.min(panTrack.length - 1, Math.max(0, Math.round(frame)))] ?? PAN_MIN;
  const swayX = (Math.sin(t * 1.1) * 4.0 + Math.sin(t * 2.15) * 1.4) / zoom;
  const swayY = (Math.cos(t * 0.85) * 3.0) / zoom;
  const hrz = Math.sin(t * 0.7) * 0.25;

  return (
    <AbsoluteFill className="cb-stage">
      <SongAudio file={config.audioFile} />
      <div
        className="cb-cam"
        style={{
          transform: `translate3d(0, 0, ${camZ.toFixed(2)}px) rotateX(${cam.rx.toFixed(3)}deg) rotateY(${cam.ry.toFixed(3)}deg) rotateZ(${(cam.rz + hrz).toFixed(3)}deg)`,
        }}
      >
        <div
          className="cb-plane"
          style={{ transform: `translate3d(${(swayX - followX).toFixed(2)}px, ${(swayY - CARD_CY).toFixed(2)}px, 0)` }}
        >
          <div className="cb-card">
            <div className="cb-head">
              <span className="cb-dot r" />
              <span className="cb-dot y" />
              <span className="cb-dot g" />
              <span className="cb-name">{song.slug}.lyric</span>
            </div>
            <div className="cb-body">
              <div className="cb-scroll" style={{ transform: `translate3d(0, ${(-scroll).toFixed(2)}px, 0)` }}>
                {layout.lines.map((line, i) => {
                  const isAct = line.rowIdx === actIdx;
                  const caretAt = isAct ? caret.col - offsets[i] : -1;
                  return (
                    <div key={i} className={`cb-line${isAct ? ' on' : ''}`} style={{ top: line.top }}>
                      <span className="cb-ln">
                        {offsets[i] === 0 ? engine.rows[line.rowIdx].def.ln : ''}
                      </span>
                      <span className="cb-code">
                        {line.chars.map((c, k) => (
                          <React.Fragment key={k}>
                            {k === caretAt ? (
                              <span
                                className="cb-caret"
                                style={{ opacity: blinkOpacity(t, caret.isTyping) }}
                              />
                            ) : null}
                            <span className={CLS[c.cls] ?? ''} style={{ opacity: charOpacity(t, c.tAppear) }}>
                              {c.ch}
                            </span>
                          </React.Fragment>
                        ))}
                        {caretAt === line.chars.length ? (
                          <span
                            className="cb-caret"
                            style={{ opacity: blinkOpacity(t, caret.isTyping) }}
                          />
                        ) : null}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
