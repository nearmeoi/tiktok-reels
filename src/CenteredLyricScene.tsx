import React, { useEffect, useState } from 'react';
import { Audio } from '@remotion/media';
import { loadFont } from '@remotion/fonts';
import {
  interpolate,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from 'remotion';
import './ideStyles.css';
import { CHAR_W, LN_W, SCOPE_TOTAL_W, SIDEBAR_W, TOKEN_GLOW } from './lyricsData';
import type { SongEngine } from './lyricEngine';
import { CustomSongPayload, resolveSong, SongId } from './songRegistry';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const smooth = (u: number) => {
  const x = clamp(u, 0, 1);
  return x * x * (3 - 2 * x);
};
const smootherstep = (a: number, b: number, t: number) => {
  if (b <= a) return t >= b ? 1 : 0;
  const u = clamp((t - a) / (b - a), 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const easeOutExpo = (u: number) => {
  const x = clamp(u, 0, 1);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
};

const DUST_PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  size: 2.5 + ((i * 7) % 5),
  bx: (i * 197) % 1080,
  by: (i * 313) % 1920,
  vx: 10 + (i % 4) * 5,
  vy: -14 - (i % 5) * 4,
  phase: i * 1.1,
  op: 0.14 + (i % 4) * 0.06,
}));

export type CenteredLyricProps = {
  readonly fadeOutAudio: boolean;
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
  // A variant can hand over an engine it has already reshaped (see styles/base).
  readonly engine?: SongEngine;
};

export const CenteredLyricScene: React.FC<CenteredLyricProps> = ({
  fadeOutAudio,
  songId = 'december',
  customSong,
  engine: given,
}) => {
  const engine = given ?? resolveSong(songId, customSong).engine;
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const { config, rows } = engine;
  const { ideMeta } = config;

  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [fontHandle] = useState(() => delayRender('Loading JetBrainsMono fonts'));

  useEffect(() => {
    Promise.all([
      loadFont({
        family: 'JetBrainsMono',
        url: staticFile('JetBrainsMono-Regular.ttf'),
        weight: '400',
      }),
      loadFont({
        family: 'JetBrainsMono',
        url: staticFile('JetBrainsMono-Bold.ttf'),
        weight: '700',
      }),
    ])
      .then(() => continueRender(fontHandle))
      .catch((err) => cancelRender(err));
  }, [fontHandle, continueRender, cancelRender]);

  const cam = engine.getCameraAtFrame(frame);
  const actIdx = engine.activeRowAt(t);
  const actRow = rows[actIdx];
  const caretState = engine.getSmoothCaretState(t, actIdx);
  const closeFactor = clamp((cam.scale - 1.25) / 0.65, 0, 1);

  const contentLeftInCodeArea = LN_W + SCOPE_TOTAL_W; // 110px
  const tabW = 4 * CHAR_W;

  // Find active synchronized cursor+camera glide transition
  const activeTransition = config.rowTransitions.find(
    (tr) => t >= tr.tMove && t <= tr.tMove + tr.glideDur,
  );
  const latestTransition = [...config.rowTransitions]
    .reverse()
    .find((tr) => t >= tr.tMove);

  let caretLeft: number;
  let caretTop: number;
  let caretGlow: string;
  let caretOpacity: number;
  let activeBarTop: number;
  let activeBarOpacity: number;

  const firstActiveRowIdx =
    config.rowTransitions.length > 0 ? config.rowTransitions[0].fromRow : 2;
  const firstActiveRow = rows[firstActiveRowIdx];

  if (t < config.introEndSec) {
    activeBarTop = firstActiveRow.rowTopInCode + 4;
    activeBarOpacity = smooth(t / config.introEndSec) * 0.85;
    caretLeft = contentLeftInCodeArea + firstActiveRow.def.tabs * tabW + 2;
    caretTop = firstActiveRow.rowTopInCode + 25;
    caretGlow = TOKEN_GLOW.kw;
    caretOpacity = t < 0.15 ? 0 : 0.12 + 0.88 * (0.5 + 0.5 * Math.cos((t - 0.15) * 8.4));
  } else if (activeTransition) {
    const u = smootherstep(
      activeTransition.tMove,
      activeTransition.tMove + activeTransition.glideDur,
      t,
    );
    const fromRow = rows[activeTransition.fromRow];
    const toRow = rows[activeTransition.toRow];
    activeBarTop = lerp(fromRow.rowTopInCode + 4, toRow.rowTopInCode + 4, u);
    activeBarOpacity = 1;
    caretLeft =
      contentLeftInCodeArea +
      lerp(fromRow.charCount, activeTransition.toCol, u) * CHAR_W +
      2;
    caretTop = lerp(fromRow.rowTopInCode + 25, toRow.rowTopInCode + 25, u);
    caretGlow = TOKEN_GLOW.fn;
    caretOpacity = 1;
  } else {
    activeBarTop = actRow.rowTopInCode + 4;
    activeBarOpacity = 1;
    caretLeft = contentLeftInCodeArea + caretState.col * CHAR_W + 2;
    caretTop = actRow.rowTopInCode + 25;
    caretGlow = caretState.glow;

    const isEndPause = t >= actRow.lastCharSec + 0.02;
    const isStartPause = t < actRow.firstVocalSec - 0.02;
    if (!caretState.isTyping && (isEndPause || isStartPause)) {
      const pauseAnchor = isEndPause
        ? actRow.lastCharSec + 0.02
        : latestTransition
        ? latestTransition.tMove + latestTransition.glideDur
        : config.introEndSec;
      caretOpacity = 0.12 + 0.88 * (0.5 + 0.5 * Math.cos((t - pauseAnchor) * 8.4));
    } else {
      caretOpacity = 1;
    }
  }

  // 3D Floating IntelliSense Popups with -cam.scrollY compensation
  const activePopup = config.popups.find((p) => t >= p.showStart && t <= p.showEnd);
  let popOp = 0;
  let popScale = 1;
  let popX = 0;
  let popY = 0;

  if (activePopup) {
    const anchorRow = rows[activePopup.rowIdx];
    const enterU = easeOutExpo((t - activePopup.showStart) / 0.10);
    const exitStart = activePopup.showEnd - 0.10;
    const exitU = t > exitStart ? 1 - smooth((t - exitStart) / 0.10) : 1;
    popOp = Math.min(enterU, exitU);
    popScale = lerp(0.91, 1.0, enterU);
    popX = anchorRow.popupAnchorX;
    // CRITICAL: subtract cam.scrollY so 3D popup remains pinned below the scrolled row
    popY = anchorRow.popupAnchorY - cam.scrollY;
  }

  // Terminal telemetry & statusbar
  const totalSecInt = Math.floor(config.durationSec);
  const curSecStr = String(Math.min(totalSecInt, Math.floor(t))).padStart(2, '0');
  const totSecStr = String(totalSecInt).padStart(2, '0');
  const badgeRow = rows.find((r) => Boolean(r.def.badge));
  const errCount = badgeRow?.def.badge && t >= badgeRow.def.badge.a ? 1 : 0;
  const colNum = Math.max(1, caretState.visibleChars + 1);
  const tlog2Op = smooth((t - ideMeta.terminal.warnAtSec) / 0.25);
  const tlog3Op = smooth((t - (ideMeta.terminal.warnAtSec + 1.2)) / 0.25);

  const vocalPulse = caretState.isTyping ? 0.72 + 0.14 * Math.sin(t * 2.4) : 0.55;
  const gStep = Math.floor(t * 24);

  let fadeOp = 0;
  if (t < 0.32) fadeOp = 1 - smooth(t / 0.32);
  else if (t > config.durationSec - 0.38) {
    fadeOp = smooth((t - (config.durationSec - 0.38)) / 0.38);
  }

  const audioFadeFrames = 15;

  return (
    <div
      className="stage-wrap"
      style={{
        filter: cam.whipSpeed > 0.06 ? 'url(#mblur)' : 'none',
      }}
    >
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <defs>
          <filter id="mblur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation={`${(cam.whipSpeed * 3.2).toFixed(2)} 0`}
            />
          </filter>
        </defs>
      </svg>

      <Audio
        src={staticFile(config.audioFile)}
        volume={
          fadeOutAudio
            ? (f) =>
                interpolate(
                  f,
                  [durationInFrames - audioFadeFrames, durationInFrames],
                  [1, 0],
                  { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
                )
            : 1
        }
      />

      <div className="stage">
        <div
          className="cam-rig"
          style={{
            transform: `translate3d(0, 0, ${cam.camZ.toFixed(2)}px) rotateX(${cam.rx.toFixed(3)}deg) rotateY(${cam.ry.toFixed(3)}deg) rotateZ(${cam.rz.toFixed(3)}deg)`,
          }}
        >
          <div
            className="editor-plane"
            style={{
              transform: `translate3d(${(-cam.focusX).toFixed(2)}px, ${(-cam.focusY).toFixed(2)}px, 0)`,
            }}
          >
            <div className="editor" style={{ width: config.editorWidth }}>
              <div className="windowbar">
                <div className="mac-dots">
                  <span className="r" />
                  <span className="y" />
                  <span className="g" />
                </div>
                <div className="wintitle">{ideMeta.windowTitle}</div>
              </div>

              <div className="sidebar" style={{ width: SIDEBAR_W }}>
                <div className="sb-head">EXPLORER</div>
                <div className="sb-proj">{ideMeta.projectName}</div>
                {ideMeta.files.map((f) => (
                  <div key={f.name} className={`sb-file${f.active ? ' on' : ''}`}>
                    <span className="sb-ico">♪</span>
                    {f.name}
                  </div>
                ))}
              </div>

              <div className="main-pane">
                <div className="tabbar">
                  <div className="tab on">
                    <span className="ico">♪</span>
                    {ideMeta.files.find((f) => f.active)?.name ?? ideMeta.files[0]?.name}
                    <span className="dot" />
                  </div>
                  <div className="tab">
                    <span className="ico">♪</span>
                    {ideMeta.tabSecondary}
                    <span className="cls">×</span>
                  </div>
                </div>

                <div className="crumbs">
                  <span>{ideMeta.crumbs[0]}</span>
                  <span className="sep">›</span>
                  <span>{ideMeta.crumbs[1]}</span>
                  <span className="sep">›</span>
                  <b>{ideMeta.crumbs[2]}</b>
                  <span className="sep">›</span>
                  <b>{actRow.def.verse || 'verse 01'}</b>
                </div>

                <div className="code-area code-area-masked">
                  <div
                    className="code-scroll"
                    style={{
                      transform: `translate3d(0, ${(-cam.scrollY).toFixed(2)}px, 0)`,
                    }}
                  >
                    <div
                      className="active-bar"
                      style={{
                        transform: `translateY(${activeBarTop}px)`,
                        opacity: activeBarOpacity,
                      }}
                    />

                    <div className="rows">
                      {rows.map((rm) => {
                        const isAct = rm.rowIdx === actIdx && t >= config.introEndSec;
                        const wavyActive =
                          rm.chars.some((c) => c.wavyId === 'callErr') &&
                          Boolean(rm.def.badge && t >= rm.def.badge.a);

                        const dist = Math.abs(rm.rowIdx - actIdx);
                        const blurPx = clamp((dist - 0.35) * 1.4 * closeFactor, 0, 3.0);
                        const dimOp = rm.def.pre
                          ? lerp(0.80, 0.52, closeFactor)
                          : isAct
                          ? 1.0
                          : lerp(0.96, 0.68, closeFactor);

                        let visibleCount = rm.charCount;
                        if (!rm.def.pre) {
                          visibleCount = 0;
                          for (const ch of rm.chars) {
                            if (t >= ch.tAppear) visibleCount++;
                          }
                        }

                        let badgeOp = 0;
                        if (rm.def.badge) {
                          badgeOp = smooth(
                            (t - rm.def.badge.a) / (rm.def.badge.b - rm.def.badge.a),
                          );
                        }

                        let reflOp = 0;
                        if (isAct && visibleCount > 0 && !activeTransition) reflOp = 0.36;
                        else if (t < config.introEndSec && rm.rowIdx === 0) reflOp = 0.16;

                        return (
                          <div
                            key={rm.def.ln}
                            className={`row${rm.def.spacer ? ' spacer' : ''}${isAct ? ' is-active' : ''}`}
                            style={{ opacity: rm.def.spacer ? 1 : dimOp }}
                          >
                            <span className="ln">{rm.def.spacer ? '' : rm.def.ln}</span>
                            <div className={`scope ${rm.def.scope ?? ''}`} />

                            {!rm.def.spacer && (
                              <div className="line-content">
                                {Array.from({ length: rm.def.tabs }, (_, g) => (
                                  <div
                                    key={g}
                                    className="tab-guide"
                                    style={{ left: g * tabW + 1 }}
                                  />
                                ))}

                                <span
                                  className="main-txt"
                                  style={{
                                    filter:
                                      blurPx > 0.05
                                        ? `blur(${blurPx.toFixed(2)}px)`
                                        : isAct
                                        ? 'brightness(1.12)'
                                        : 'none',
                                  }}
                                >
                                  {rm.chars.map((c, idx) => {
                                    const isShown = rm.def.pre || t >= c.tAppear;
                                    const charOp = !isShown
                                      ? 0
                                      : rm.def.pre
                                      ? 1
                                      : clamp((t - c.tAppear) / 0.045, 0.35, 1);
                                    const isWavy = wavyActive && c.wavyId === 'callErr';
                                    return (
                                      <span
                                        key={idx}
                                        className={`ch tk-${c.cls}${isWavy ? ' wavy-err' : ''}`}
                                        style={{ opacity: charOp }}
                                      >
                                        {c.ch}
                                      </span>
                                    );
                                  })}
                                </span>

                                {isAct && !activeTransition && caretState.pairChar && (
                                  <span
                                    className={`pair-ghost tk-${caretState.pairCls}`}
                                    style={{ left: caretState.visibleChars * CHAR_W }}
                                  >
                                    {caretState.pairChar}
                                  </span>
                                )}

                                {rm.def.badge && (
                                  <span
                                    className={`badge ${rm.def.badge.cls}`}
                                    style={{
                                      opacity: badgeOp,
                                      transform: `translateX(${lerp(-10, 0, badgeOp)}px)`,
                                    }}
                                  >
                                    {rm.def.badge.text}
                                  </span>
                                )}

                                <div className="reflect-wrap" style={{ opacity: reflOp }}>
                                  <span className="reflect-txt">
                                    {rm.chars.map((c, idx) => {
                                      const isShown = rm.def.pre || t >= c.tAppear;
                                      const charOp = !isShown ? 0 : 1;
                                      const isWavy = wavyActive && c.wavyId === 'callErr';
                                      return (
                                        <span
                                          key={idx}
                                          className={`ch tk-${c.cls}${isWavy ? ' wavy-err' : ''}`}
                                          style={{ opacity: charOp }}
                                        >
                                          {c.ch}
                                        </span>
                                      );
                                    })}
                                  </span>
                                  {rm.def.badge && (
                                    <span
                                      className={`reflect-badge ${rm.def.badge.cls}`}
                                      style={{ opacity: badgeOp }}
                                    >
                                      {rm.def.badge.text}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div
                      className="caret"
                      style={{
                        transform: `translate3d(${caretLeft.toFixed(2)}px, ${caretTop.toFixed(2)}px, 0)`,
                        opacity: caretOpacity,
                        boxShadow: `0 0 12px 2px #fff, 0 0 28px 7px ${caretGlow}`,
                      }}
                    />
                  </div>
                </div>

                <div className="terminal">
                  <div className="hd">
                    <span>PROBLEMS</span>
                    <span>OUTPUT</span>
                    <b>TERMINAL</b>
                    <span>AUDIO STREAM</span>
                  </div>
                  <div className="tline">
                    <span className="host">{ideMeta.terminal.host}</span>{' '}
                    <span className="path">{ideMeta.terminal.path}</span>{' '}
                    <span className="cmd">{ideMeta.terminal.cmd}</span>
                  </div>
                  <div className="tline">
                    <span className="tag tag-info">INFO</span>
                    {ideMeta.terminal.infoLine}
                  </div>
                  <div className="tline" style={{ opacity: tlog2Op }}>
                    <span className="tag tag-warn">WARN</span>
                    {ideMeta.terminal.warnLine}
                  </div>
                  <div className="tline" style={{ opacity: tlog3Op }}>
                    <span className="tag tag-wait">
                      {t >= ideMeta.terminal.doneAtSec ? 'DONE' : 'WAIT'}
                    </span>
                    {t >= ideMeta.terminal.doneAtSec ? 'session complete · ' : 'line open · '}
                    <span>
                      00:{curSecStr} / 00:{totSecStr}
                    </span>
                  </div>
                  <div className="term-prog-wrap">
                    <div
                      className="term-prog"
                      style={{ width: `${clamp(t / config.durationSec, 0, 1) * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="statusbar">
                <span className="branch">⎇ main*</span>
                <span>⊗ {errCount}  ⚠ 0</span>
                <span className="live">• LIVE SYNC</span>
                <span className="sp" />
                <span>
                  Ln {actRow.def.ln}, Col {colNum}
                </span>
                <span>UTF-8</span>
                <span>Pure Lyric</span>
              </div>

              <div className="lcd-grid" />
            </div>

            {activePopup && (
              <div
                className="intellisense"
                style={{
                  opacity: popOp,
                  transform: `translate3d(${popX.toFixed(2)}px, ${popY.toFixed(2)}px, 22px) scale(${popScale.toFixed(3)})`,
                }}
              >
                {activePopup.items.map((it) => (
                  <div key={it.name} className={`is-row${it.on ? ' on' : ''}`}>
                    <span className={`is-ico ${it.c}`}>{it.ico}</span>
                    <span>{it.name}</span>
                    <span className="is-sig">{it.sig}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="dust">
          {DUST_PARTICLES.map((m, i) => {
            const x = ((m.bx + m.vx * t + Math.sin(t * 0.9 + m.phase) * 18) % 1080 + 1080) % 1080;
            const y = ((m.by + m.vy * t + Math.cos(t * 0.7 + m.phase) * 14) % 1920 + 1920) % 1920;
            return (
              <div
                key={i}
                className="mote"
                style={{
                  width: m.size,
                  height: m.size,
                  transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`,
                  opacity: m.op * (0.65 + 0.35 * Math.sin(t * 1.4 + m.phase)),
                }}
              />
            );
          })}
        </div>

        <div className="ambient-glow" style={{ opacity: vocalPulse }} />
        <div className="vignette" />
        <div
          className="grain"
          style={{
            transform: `translate(${(gStep * 37) % 97}px, ${(gStep * 61) % 89}px)`,
          }}
        />
        <div className="fade-overlay" style={{ opacity: fadeOp }} />
      </div>
    </div>
  );
};
