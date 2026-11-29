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
import {
  activeRowAt,
  CHAR_W,
  LN_W,
  ROW_LAYOUT,
  ROW_TRANSITIONS,
  SCOPE_TOTAL_W,
  SIDEBAR_W,
  TOKEN_GLOW,
} from './lyricsData';
import { getCameraAtFrame, getSmoothCaretState } from './cameraPhysics';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const smooth = (u: number) => {
  const x = clamp(u, 0, 1);
  return x * x * (3 - 2 * x);
};
const smootherstep = (a: number, b: number, t: number) => {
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

export type LyricIdeProps = {
  readonly fadeOutAudio: boolean;
};

export const LyricIdeScene: React.FC<LyricIdeProps> = ({ fadeOutAudio }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const isFull30s = durationInFrames > 700;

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

  const cam = getCameraAtFrame(frame);
  const actIdx = activeRowAt(t);
  const actRow = ROW_LAYOUT[actIdx];
  const caretState = getSmoothCaretState(t, actIdx);
  const closeFactor = clamp((cam.scale - 1.25) / 0.65, 0, 1);

  const contentLeftInCodeArea = LN_W + SCOPE_TOTAL_W; // 110px
  const tabW = 4 * CHAR_W;

  // Check if currently in a synchronized cursor+camera glide between rows
  const activeTransition = ROW_TRANSITIONS.find(
    (tr) => t >= tr.tMove && t <= tr.tMove + tr.glideDur,
  );

  let caretLeft: number;
  let caretTop: number;
  let caretGlow: string;
  let caretOpacity: number;
  let activeBarTop: number;
  let activeBarOpacity: number;

  if (t < 2.85) {
    activeBarTop = ROW_LAYOUT[2].rowTopInCode + 4;
    activeBarOpacity = smooth((t - 1.6) / 1.0) * 0.7;
    caretLeft = contentLeftInCodeArea + 2;
    caretTop = ROW_LAYOUT[2].rowTopInCode + 25;
    caretGlow = TOKEN_GLOW.kw;
    caretOpacity = t < 0.35 ? 0 : 0.12 + 0.88 * (0.5 + 0.5 * Math.cos((t - 0.35) * 8.0));
  } else if (activeTransition) {
    // Synchronized smooth diagonal glide of caret + active-bar alongside camera
    const u = smootherstep(
      activeTransition.tMove,
      activeTransition.tMove + activeTransition.glideDur,
      t,
    );
    const fromRow = ROW_LAYOUT[activeTransition.fromRow];
    const toRow = ROW_LAYOUT[activeTransition.toRow];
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

    // Blink crisply during every multi-second end-of-line & arrival hold
    let pauseStart: number | null = null;
    if (t >= 4.72 && t < 6.75) pauseStart = 4.72;
    else if (t >= 7.01 && t < 7.46) pauseStart = 7.01;
    else if (t >= 9.22 && t < 11.70) pauseStart = 9.22;
    else if (t >= 11.96 && t < 12.43) pauseStart = 11.96;
    else if (t >= 14.48 && t < 14.92) pauseStart = 14.48;
    else if (t >= 15.16 && t < 15.43) pauseStart = 15.16;
    else if (t >= 18.58 && t < 22.65) pauseStart = 18.58;
    else if (t >= 22.95 && t < 23.63) pauseStart = 22.95;
    else if (t >= 27.72) pauseStart = 27.72;

    caretOpacity =
      pauseStart !== null
        ? 0.12 + 0.88 * (0.5 + 0.5 * Math.cos((t - pauseStart) * 8.4))
        : 1;
  }

  // 3D Floating IntelliSense Popups (#1 on Row 2 at 4.06-4.54s, #2 on Row 7 at 23.96-24.44s)
  const r2 = ROW_LAYOUT[2];
  const r7 = ROW_LAYOUT[7];
  const pop1Show = t >= 4.06 && t <= 4.54;
  const pop2Show = t >= 23.96 && t <= 24.44;
  const activePopup = pop1Show ? 1 : pop2Show ? 2 : 0;

  let popOp = 0;
  let popScale = 1;
  let popX = r2.popupAnchorX;
  let popY = r2.popupAnchorY;

  if (activePopup === 1) {
    const enterU = easeOutExpo((t - 4.06) / 0.11);
    const exitU = t > 4.44 ? 1 - smooth((t - 4.44) / 0.10) : 1;
    popOp = Math.min(enterU, exitU);
    popScale = lerp(0.91, 1.0, enterU);
    popX = r2.popupAnchorX;
    popY = r2.popupAnchorY;
  } else if (activePopup === 2) {
    const enterU = easeOutExpo((t - 23.96) / 0.11);
    const exitU = t > 24.34 ? 1 - smooth((t - 24.34) / 0.10) : 1;
    popOp = Math.min(enterU, exitU);
    popScale = lerp(0.91, 1.0, enterU);
    popX = r7.popupAnchorX;
    popY = r7.popupAnchorY;
  }

  const popupItems =
    activePopup === 2
      ? [
          { ico: 'm', c: 'c1', name: 'walkedIn', sig: '("the party")', on: true },
          { ico: 'm', c: 'c2', name: 'walkedAway', sig: '()', on: false },
          { ico: 'f', c: 'c3', name: 'waited', sig: '(outside)', on: false },
        ]
      : [
          { ico: 'm', c: 'c1', name: 'call', sig: '(you)', on: true },
          { ico: 'm', c: 'c2', name: 'confess', sig: '(all)', on: false },
          { ico: 'f', c: 'c3', name: 'close', sig: '()', on: false },
        ];

  // Terminal live logs & statusbar
  const secStr = String(Math.min(30, Math.floor(t))).padStart(2, '0');
  const errCount = t >= 4.90 ? 1 : 0;
  const warnCount = 0;
  const colNum = Math.max(1, caretState.visibleChars + 1);
  const tlog2Op = smooth((t - 4.90) / 0.25);
  const tlog3Op = smooth((t - 7.48) / 0.25);

  const vocalPulse =
    (t >= 2.95 && t <= 9.5) || (t >= 12.4 && t <= 18.8) || (t >= 23.6 && t <= 28.0)
      ? 0.55 + 0.12 * Math.sin(t * 2.2)
      : 0.4;
  const gStep = Math.floor(t * 24);

  let fadeOp = 0;
  if (t < 0.42) fadeOp = 1 - smooth(t / 0.42);
  else if (isFull30s && t > 29.40) fadeOp = smooth((t - 29.40) / 0.58);

  const audioFadeFrames = isFull30s ? 36 : 18;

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
        src={staticFile('song-30s.mp3')}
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
            <div className="editor">
              <div className="windowbar">
                <div className="mac-dots">
                  <span className="r" />
                  <span className="y" />
                  <span className="g" />
                </div>
                <div className="wintitle">whatIfICall.lyric — ALEX CRICHTON</div>
              </div>

              <div className="sidebar" style={{ width: SIDEBAR_W }}>
                <div className="sb-head">EXPLORER</div>
                <div className="sb-proj">▾ ALEX-CRICHTON</div>
                <div className="sb-file on">
                  <span className="sb-ico">♪</span>whatIfICall.lyric
                </div>
                <div className="sb-file">
                  <span className="sb-ico">♪</span>holiday.mem
                </div>
                <div className="sb-file">
                  <span className="sb-ico">♪</span>yourGhost.log
                </div>
                <div className="sb-file">
                  <span className="sb-ico">♪</span>party.coat
                </div>
              </div>

              <div className="main-pane">
                <div className="tabbar">
                  <div className="tab on">
                    <span className="ico">♪</span>whatIfICall.lyric
                    <span className="dot" />
                  </div>
                  <div className="tab">
                    <span className="ico">♪</span>holiday.mem
                    <span className="cls">×</span>
                  </div>
                </div>

                <div className="crumbs">
                  <span>alex-crichton</span>
                  <span className="sep">›</span>
                  <span>memories</span>
                  <span className="sep">›</span>
                  <b>whatIfICall</b>
                  <span className="sep">›</span>
                  <b>{actRow.def.verse || 'verse 01'}</b>
                </div>

                <div className="code-area">
                  <div
                    className="active-bar"
                    style={{
                      transform: `translateY(${activeBarTop}px)`,
                      opacity: activeBarOpacity,
                    }}
                  />

                  <div className="rows">
                    {ROW_LAYOUT.map((rm) => {
                      const isAct = rm.rowIdx === actIdx && t >= 2.85;
                      const wavyActive = rm.rowIdx === 2 && t >= 4.90;

                      const dist = Math.abs(rm.rowIdx - actIdx);
                      const blurPx = clamp((dist - 0.35) * 1.4 * closeFactor, 0, 3.0);
                      const dimOp = rm.def.pre
                        ? lerp(0.75, 0.45, closeFactor)
                        : isAct
                        ? 1.0
                        : lerp(0.95, 0.58, closeFactor);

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
                      if (isAct && visibleCount > 0 && !activeTransition) reflOp = 0.28;
                      else if (t < 2.85 && rm.rowIdx === 0) reflOp = 0.14;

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
                                  filter: blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : 'none',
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

                <div className="terminal">
                  <div className="hd">
                    <span>PROBLEMS</span>
                    <span>OUTPUT</span>
                    <b>TERMINAL</b>
                    <span>AUDIO STREAM</span>
                  </div>
                  <div className="tline">
                    <span className="host">alex@memories</span>{' '}
                    <span className="path">~/what-if-i-call (main*)</span>{' '}
                    <span className="cmd">$ play --track whatIfICall.mp3</span>
                  </div>
                  <div className="tline">
                    <span className="tag tag-info">INFO</span>synth pad initialized · 48kHz stereo
                  </div>
                  <div className="tline" style={{ opacity: tlog2Op }}>
                    <span className="tag tag-warn">WARN</span>outgoing call to &quot;you&quot; · ringing...
                  </div>
                  <div className="tline" style={{ opacity: tlog3Op }}>
                    <span className="tag tag-wait">{t >= 27.8 ? 'DONE' : 'WAIT'}</span>
                    {t >= 27.8 ? 'session complete · ' : 'line open · '}
                    <span>00:{secStr} / 00:30</span>
                  </div>
                  <div className="term-prog-wrap">
                    <div
                      className="term-prog"
                      style={{ width: `${clamp(t / 30, 0, 1) * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="statusbar">
                <span className="branch">⎇ main*</span>
                <span>⊗ {errCount}  ⚠ {warnCount}</span>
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

            <div
              className="intellisense"
              style={{
                opacity: popOp,
                transform: `translate3d(${popX}px, ${popY}px, 22px) scale(${popScale.toFixed(3)})`,
              }}
            >
              {popupItems.map((it) => (
                <div key={it.name} className={`is-row${it.on ? ' on' : ''}`}>
                  <span className={`is-ico ${it.c}`}>{it.ico}</span>
                  <span>{it.name}</span>
                  <span className="is-sig">{it.sig}</span>
                </div>
              ))}
            </div>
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
