import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CustomSongPayload, resolveSong, SongId } from '../../src/songRegistry';
import { PERSPECTIVE } from '../../src/lyricsData';
import { blinkOpacity, buildLayout, buildScrollTrack, charOpacity } from '../shared/lyricLayout';
import { SongAudio } from '../shared/SongAudio';
import { useRobotoMono } from './useRobotoMono';
import { codeRows, typedCount } from './codeLyrics';
import './style.css';

const MAX_CHARS = 34;
const LINE_H = 58;
const GAP = 22;
// Active row parked 700px down the card: ~12 typed lines stay above it, and the
// card still covers the frame when the camera pulls back at the intro.
const ANCHOR = 700;
const CARD_W = 968;
const HEAD_H = 74;
const CARD_CY = HEAD_H + ANCHOR + LINE_H / 2;
// Wide enough that the line numbers stay in shot at the tightest zoom.
const GUTTER = 120;
const FONT_PX = 36;
const ADV = FONT_PX * 0.6;
// The perspective origin, and the point the rig rotates around.
const HALF_W = 540;
// Keep this much card outside the frame edge, so the gutter clears the border.
const EDGE = 60;

// 968px card vs the 1280px IDE the engine's scale was tuned on, so 1.46 keeps the
// same on-screen density (75px glyphs, ~19 characters in frame).
const ZOOM_MUL = 1.46;
const PAN_LEAD = 24;
const PAN_FOLLOW = 0.88;

const CLS: Record<string, string> = {
  cmt: 'cb-cmt',
  pron: 'cb-pron',
  fn: 'cb-fn',
  kw: 'cb-kw',
  str: 'cb-str',
  p: 'cb-p',
  br: 'cb-p',
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// base = one code block: header bar, line numbers, syntax-coloured lyrics, caret,
// shot as a close-up whose camera rides the caret as the line types.
export const BaseScene: React.FC<{
  readonly fadeOutAudio?: boolean;
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
}> = ({ songId, customSong }) => {
  const fontLoaded = useRobotoMono();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const song = resolveSong(songId, customSong);
  const { engine } = song;
  const { config } = engine;
  const t = frame / fps;

  const rows = useMemo(() => codeRows(engine.rows), [engine]);

  const { layout, scrollTrack, offsets } = useMemo(() => {
    const l = buildLayout(rows, MAX_CHARS, LINE_H, GAP, true);
    const s = buildScrollTrack(l.rowTop, engine.activeRowAt, ANCHOR, config.fps, config.durationSec);
    const seen: Record<number, number> = {};
    const o = l.lines.map((line) => {
      const start = seen[line.rowIdx] ?? 0;
      seen[line.rowIdx] = start + line.chars.length;
      return start;
    });
    return { layout: l, scrollTrack: s, offsets: o };
  }, [rows, engine, config.fps, config.durationSec]);

  // Prefix widths in Roboto Mono, so the camera aims at the caret itself instead of
  // guessing a grid. Frames only render once the font has loaded.
  const widths = useMemo(() => {
    if (!fontLoaded || typeof document === 'undefined') return null;
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return null;
    ctx.font = `400 ${FONT_PX}px 'Roboto Mono'`;
    return rows.map((row) => {
      const out: number[] = [0];
      let s = '';
      for (const c of row.chars) {
        s += c.ch;
        out.push(ctx.measureText(s).width);
      }
      return out;
    });
  }, [rows, fontLoaded]);

  const zoomAt = (f: number) => engine.getCameraAtFrame(f).scale * ZOOM_MUL;

  // Caret x in card pixels. A wrapped row restarts its x on the next display line,
  // so the prefix is measured from that line's first character.
  const caretXAt = (rowIdx: number, col: number): number => {
    const w = widths?.[rowIdx];
    if (!w) return GUTTER + col * ADV;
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

  // The pan is sprung (same critically-damped 480Hz integration as the engine), so
  // a soft wrap back to column 0 glides instead of snapping the card sideways. The
  // stops depend on the frame's zoom: the card must always reach past both edges.
  const panTrack = useMemo(() => {
    if (!widths) return null;
    const total = Math.ceil(config.durationSec * config.fps) + 2;
    const sub = 8;
    const dt = 1 / (config.fps * sub);
    // Fast enough that a wrap or row change (caret jumping back to the line start)
    // settles in under half a second; slower springs park the caret off frame.
    const omega = 14;
    const targetAt = (sec: number, f: number) => {
      const idx = engine.activeRowAt(sec);
      const x = caretXAt(idx, typedCount(rows[idx], sec));
      const edge = HALF_W / zoomAt(f) + EDGE;
      return clamp(GUTTER + (x - GUTTER) * PAN_FOLLOW + PAN_LEAD, edge, CARD_W - edge);
    };
    let p = targetAt(0, 0);
    let v = 0;
    const out: number[] = [];
    for (let f = 0; f < total; f++) {
      out.push(p);
      for (let k = 0; k < sub; k++) {
        const target = targetAt((f + (k + 0.5) / sub) / config.fps, f);
        const acc = omega * omega * (target - p) - 2 * omega * v;
        v += acc * dt;
        p += v * dt;
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [widths, layout, rows, engine, config.fps, config.durationSec]);

  const actIdx = engine.activeRowAt(t);
  const caretIdx = typedCount(rows[actIdx], t);
  const act = engine.getSmoothCaretState(t, actIdx);
  const scroll = scrollTrack[Math.min(scrollTrack.length - 1, Math.max(0, Math.round(frame)))] ?? 0;

  // The caret's display line: a soft-wrapped row puts its tail on a lower line, so
  // the offset comes from that line's start (out-of-range on the others, so the
  // caret only draws once).
  const cam = engine.getCameraAtFrame(frame);
  const zoom = cam.scale * ZOOM_MUL;
  const camZ = PERSPECTIVE * (1 - 1 / zoom);
  const followX =
    panTrack?.[Math.min(panTrack.length - 1, Math.max(0, Math.round(frame)))] ??
    HALF_W / zoom + EDGE;
  // Handheld sway, divided by the zoom so it stays a few screen pixels.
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
          style={{
            transform: `translate3d(${(swayX - followX).toFixed(2)}px, ${(swayY - CARD_CY).toFixed(2)}px, 0)`,
          }}
        >
          <div className="cb-backdrop" />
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
                  const caretAt = isAct ? caretIdx - offsets[i] : -1;
                  return (
                    <div key={i} className={`cb-line${isAct ? ' on' : ''}`} style={{ top: line.top }}>
                      <span className="cb-ln">
                        {offsets[i] === 0 ? rows[line.rowIdx].def.ln : ''}
                      </span>
                      <span className="cb-code">
                        {line.chars.map((c, k) => (
                          <React.Fragment key={k}>
                            {k === caretAt ? (
                              <span
                                className="cb-caret"
                                style={{ opacity: blinkOpacity(t, act.isTyping) }}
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
                            style={{ opacity: blinkOpacity(t, act.isTyping) }}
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
