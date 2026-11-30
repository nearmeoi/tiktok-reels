import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CustomSongPayload, resolveSong, SongId } from '../../src/songRegistry';
import { blinkOpacity, buildLayout, buildScrollTrack, charOpacity } from '../shared/lyricLayout';
import { SongAudio } from '../shared/SongAudio';
import { CHAR_W, PixelGlyph } from './pixelFont';
import { ScooterSprite, SPRITE_H, SPRITE_W } from './scooterSprite';
import './style.css';

// Fixed camera: the car stays put and the night city slides past it, the same
// side-on framing as reff/videoframe_609.png. Only the parallax layers move.
const SCREEN_W = 1080;
const TILE = 2160; // one seamless repeat of the parallax art

// Lyric page: pixel glyphs in the sky band above the treeline.
const MAX_CHARS = 18;
const LINE_H = 84;
const GAP = 38;
const ANCHOR = 560;

const rand = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const BUILDINGS = Array.from({ length: 5 }, (_, i) => ({
  x: i * 440 + Math.round(rand(i + 31) * 40),
  w: 250 + Math.round(rand(i + 71) * 120),
  h: 120 + Math.round(rand(i + 111) * 150),
  wins: 8 + Math.floor(rand(i + 151) * 6),
}));

const PINES = Array.from({ length: 24 }, (_, i) => ({
  x: i * 92 + Math.round(rand(i + 11) * 40),
  w: 60 + Math.round(rand(i + 51) * 70),
  h: 80 + Math.round(rand(i + 91) * 120),
}));

const STARS = [
  { x: 118, y: 208 }, { x: 262, y: 300 }, { x: 86, y: 470 }, { x: 332, y: 516 },
  { x: 980, y: 520 }, { x: 878, y: 428 }, { x: 1012, y: 660 }, { x: 158, y: 700 },
  { x: 60, y: 852 }, { x: 500, y: 132 }, { x: 620, y: 250 }, { x: 952, y: 878 },
  { x: 404, y: 900 }, { x: 762, y: 700 },
];

const LAMPS = [180, 1260];
const BENCHES = [720, 1800];
const LANES = [
  { y: 1330, h: 6, o: 0.05, v: 420 },
  { y: 1560, h: 8, o: 0.07, v: 760 },
  { y: 1830, h: 12, o: 0.1, v: 1200 },
];

// Traced Honda Beat sprite with a larger rider, 6px per art pixel: 324x252, same bit
// size as the lyric glyphs. Tyres land just past the curb.
const VEH_PX = 6;
const VEH_W = SPRITE_W * VEH_PX;
const VEH_H = SPRITE_H * VEH_PX;

const Scooter: React.FC<{ readonly bob: number }> = ({ bob }) => (
  <div
    className="pd-veh"
    style={{
      left: (SCREEN_W - VEH_W) / 2,
      top: 1140 - VEH_H + 24, // tyres sit just past the curb, on the road
      width: VEH_W,
      height: VEH_H,
      transform: `translate3d(0, ${bob.toFixed(2)}px, 0)`,
    }}
  >
    <div className="pd-veh-shadow" />
    <div className="pd-beam" />
    <ScooterSprite px={VEH_PX} />
  </div>
);

export const PixelDriveScene: React.FC<{
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
}> = ({ songId, customSong }) => {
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
  // The // header row is not sung: keep it off screen so only lyrics show.
  const lines = layout.lines.filter((l) => !engine.rows[l.rowIdx].def.pre);

  // Caret sits after the last revealed character of the active row.
  const actLines = layout.lines.filter((l) => l.rowIdx === actIdx);
  const total = actLines.reduce((a, l) => a + l.chars.length, 0);
  const caretIdx = Math.min(caret.visibleChars, total);
  let caretLeft = 0;
  let caretTop = 0;
  let acc = 0;
  for (const l of actLines) {
    if (caretIdx <= acc + l.chars.length) {
      caretLeft = (SCREEN_W - l.chars.length * CHAR_W) / 2 + (caretIdx - acc) * CHAR_W;
      caretTop = l.top;
      break;
    }
    acc += l.chars.length;
  }

  // Road speed breathes a little so the drive never looks like a static loop.
  const drift = 1 + 0.05 * Math.sin(t * 0.7);
  const farX = -((t * 34 * drift) % TILE);
  const nearX = -((t * 220 * drift) % TILE);
  const bob = Math.sin(t * 7.2) * 1.5 + Math.sin(t * 13.1) * 0.6;
  const fade = Math.max(0, Math.min(1, (config.durationSec - t) / 0.45));

  return (
    <AbsoluteFill className="pd-stage" style={{ opacity: fade }}>
      <SongAudio file={config.audioFile} />

      <div className="pd-sky" />
      {STARS.map((s, i) => (
        <div
          key={i}
          className="pd-star"
          style={{ left: s.x, top: s.y, opacity: 0.3 + 0.3 * Math.sin(t * 1.6 + i * 1.7) }}
        />
      ))}
      <div className="pd-moon">
        <div className="pd-crater a" />
        <div className="pd-crater b" />
        <div className="pd-crater c" />
      </div>

      <div className="pd-far" style={{ transform: `translate3d(${farX.toFixed(1)}px, 0, 0)` }}>
        {[0, TILE].map((off) => (
          <React.Fragment key={off}>
            {BUILDINGS.map((b, i) => (
              <div key={`b${i}`} className="pd-bldg" style={{ left: off + b.x, width: b.w, height: b.h }}>
                {Array.from({ length: b.wins }, (_, k) => (
                  <div
                    key={k}
                    className="pd-win"
                    style={{
                      left: 26 + (k % 4) * 52,
                      top: 28 + Math.floor(k / 4) * 40,
                      opacity: (k + i) % 4 === 0 ? 0.22 : 0.6,
                    }}
                  />
                ))}
              </div>
            ))}
            {PINES.map((p, i) => (
              <div key={`p${i}`} className="pd-pine" style={{ left: off + p.x, width: p.w, height: p.h }} />
            ))}
          </React.Fragment>
        ))}
      </div>

      <div className="pd-verge" />
      <div className="pd-verge-line" />

      <div className="pd-near" style={{ transform: `translate3d(${nearX.toFixed(1)}px, 0, 0)` }}>
        {[0, TILE].map((off) => (
          <React.Fragment key={off}>
            {LAMPS.map((x, i) => (
              <div key={`l${i}`} className="pd-lamp" style={{ left: off + x }}>
                <div className="pd-lamp-post" />
                <div className="pd-lamp-globe" />
                <div className="pd-lamp-base" />
              </div>
            ))}
            {BENCHES.map((x, i) => (
              <div key={`be${i}`} className="pd-bench" style={{ left: off + x }}>
                <div className="pd-bench-back" />
                <div className="pd-bench-back2" />
                <div className="pd-bench-slat a" />
                <div className="pd-bench-slat b" />
                <div className="pd-bench-slat c" />
                <div className="pd-bench-slat d" />
                <div className="pd-bench-seat" />
                <div className="pd-bench-leg l" />
                <div className="pd-bench-leg r" />
              </div>
            ))}
          </React.Fragment>
        ))}
      </div>

      <div className="pd-road" />
      {LANES.map((l, i) => (
        <div
          key={i}
          className="pd-lane"
          style={{
            top: l.y,
            height: l.h,
            opacity: l.o,
            transform: `translate3d(${(-((t * l.v) % 240)).toFixed(1)}px, 0, 0)`,
          }}
        />
      ))}

      <Scooter bob={bob} />

      <div className="pd-lyrics">
        <div className="pd-scroll" style={{ transform: `translate3d(0, ${(-scroll).toFixed(2)}px, 0)` }}>
          {lines.map((l, i) => {
            const isAct = l.rowIdx === actIdx;
            const dist = Math.abs(l.rowIdx - actIdx);
            const op = isAct ? 1 : Math.max(0, 0.42 - dist * 0.16);
            const left = (SCREEN_W - l.chars.length * CHAR_W) / 2;
            return (
              <div key={i} className={`pd-line${isAct ? ' on' : ''}`} style={{ top: l.top, left, opacity: op }}>
                {l.chars.map((c, k) => {
                  const age = t - c.tAppear;
                  const rise = age < 0 ? 0 : Math.sin(age * 16) * Math.exp(-age * 6) * 12;
                  return (
                    <PixelGlyph
                      key={k}
                      ch={c.ch}
                      color={isAct ? '#ecffff' : '#2f6d80'}
                      style={{
                        left: k * CHAR_W,
                        top: 0,
                        opacity: charOpacity(t, c.tAppear),
                        transform: `translateY(${rise.toFixed(2)}px)`,
                      }}
                    />
                  );
                })}
              </div>
            );
          })}
          <div
            className="pd-caret"
            style={{
              left: caretLeft,
              top: caretTop,
              opacity: blinkOpacity(t, caret.isTyping),
            }}
          />
        </div>
      </div>

      <div className="pd-grain" />
    </AbsoluteFill>
  );
};
