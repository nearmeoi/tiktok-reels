import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useDelayRender, useVideoConfig } from 'remotion';
import { CustomSongPayload, resolveSong, SongId } from '../../src/songRegistry';
import { blinkOpacity, buildScrollTrack, charOpacity } from '../shared/lyricLayout';
import { SongAudio } from '../shared/SongAudio';
import { useAppleFont } from '../shared/useAppleFont';
import { getChatRows } from './plainLines';
import './style.css';

// The thread sits at the bottom of the screen: the newest bubble rides just above
// the input bar and older lines scroll up. Both numbers come from style.css
// (.im-thread top 320 / bottom 210, 80px fade at the bottom).
const THREAD_H = 1390;
const BOTTOM_PAD = 100;

// A bubble lands this long before its first letter, and rises this far while
// fading in. The scroll leads by the same amount so the push-up starts with it.
const ENTER_LEAD = 0.5;
const ENTER_RISE = 56;

// Camera. The whole phone screen is one rigid screenshot that gets pushed in and
// swung; the shot glides from bubble to bubble with a keyframed ease, then keeps
// drifting toward the word being typed, so the camera always has work to do.
const CAM_FILL_W = 940; // bubble width after zoom: fills the 1080 frame, 70px margin
const CAM_MAX_ZOOM = 2.6; // cap, so a two-word line doesn't fill the screen at 5x
const CAM_FOCUS_Y = 960; // where the active bubble's centre lands
const CAM_MOVE_SEC = 1.2; // how long a bubble-to-bubble glide takes
const WORD_FOLLOW = 0.18; // how far the camera drifts toward the active word
const SCREEN_W = 1080;
const THREAD_TOP = 320; // matches .im-thread top in style.css
// A settled bubble always rests with its bottom here (see the scroll target below),
// so a word's on-screen centre is fixed relative to the bubble and the camera
// never chases the scroll.
const BUBBLE_BOTTOM = THREAD_TOP + THREAD_H - BOTTOM_PAD;

// Measured layout of one bubble inside the scroll content, before any transform.
type BubbleBox = { readonly top: number; readonly bottom: number; readonly left: number; readonly width: number };
// Same, for one word inside a bubble: the camera locks onto the word being typed.
type WordBox = { readonly left: number; readonly top: number; readonly width: number; readonly height: number };

// Word onsets for a row, in the same order as the `.im-word` spans in the DOM.
function rowWords(row: { readonly chars: readonly { readonly ch: string; readonly tAppear: number }[] }) {
  const out: number[] = [];
  let start = -1;
  for (const c of row.chars) {
    if (c.ch === ' ') {
      if (start >= 0) out.push(start);
      start = -1;
    } else if (start < 0) {
      start = c.tAppear;
    }
  }
  if (start >= 0) out.push(start);
  return out;
}

// Ease in, ease out, then a small swing past the target before it settles.
function swing(u: number) {
  const c1 = 1.0;
  const c2 = c1 * 1.525;
  return u < 0.5
    ? (Math.pow(2 * u, 2) * ((c2 + 1) * 2 * u - c2)) / 2
    : (Math.pow(2 * u - 2, 2) * ((c2 + 1) * (u * 2 - 2) + c2) + 2) / 2;
}

const Signal: React.FC = () => (
  <svg width="40" height="26" viewBox="0 0 40 26">
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={i * 10} y={20 - i * 6} width="7" height={6 + i * 6} rx="1.6" fill="#000" />
    ))}
  </svg>
);

const Wifi: React.FC = () => (
  <svg width="34" height="26" viewBox="0 0 34 26" fill="none">
    <path d="M17 24.4a2.4 2.4 0 100-4.8 2.4 2.4 0 000 4.8Z" fill="#000" />
    <path d="M8.4 14.6a12.6 12.6 0 0117.2 0" stroke="#000" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M3 9.2a20 20 0 0128 0" stroke="#000" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

const Battery: React.FC = () => (
  <svg width="52" height="26" viewBox="0 0 52 26">
    <rect x="1.2" y="1.2" width="44" height="23.6" rx="6" stroke="#000" strokeWidth="1.8" fill="none" opacity="0.4" />
    <rect x="4" y="4" width="34" height="18" rx="4" fill="#000" />
    <path d="M47.6 9.4a4 4 0 010 7.2V9.4Z" fill="#000" opacity="0.4" />
  </svg>
);

const Play: React.FC = () => (
  <svg width="36" height="26" viewBox="0 0 36 26" fill="none">
    <rect x="1.4" y="1.4" width="24" height="23.2" rx="6" stroke="#007AFF" strokeWidth="2.4" />
    <path d="M30 6.6l4.6-3v18.8L30 19.4V6.6Z" stroke="#007AFF" strokeWidth="2.4" strokeLinejoin="round" />
  </svg>
);

// The song as an iMessage thread: one plain-lyric bubble per sung line, typed in.
// SF Pro is proportional, so bubble heights are measured from the DOM after the
// font finishes loading instead of being derived from a fixed character grid.
export const IMessageScene: React.FC<{
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
}> = ({ songId, customSong }) => {
  const fontsLoaded = useAppleFont();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { delayRender, continueRender } = useDelayRender();
  const [measureHandle] = useState(() => delayRender('Measuring iMessage bubbles'));
  const releasedRef = useRef(false);

  const song = resolveSong(songId, customSong);
  const { engine } = song;
  const { config } = engine;
  const chatRows = useMemo(() => getChatRows(songId, customSong), [songId, customSong]);
  const t = frame / fps;
  const actIdx = engine.activeRowAt(t);

  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [boxes, setBoxes] = useState<readonly BubbleBox[] | null>(null);
  const [wordBoxes, setWordBoxes] = useState<readonly (readonly WordBox[])[] | null>(null);

  useLayoutEffect(() => {
    if (!fontsLoaded) return;
    rowRefs.current.length = chatRows.length;
    setBoxes(
      rowRefs.current.map((el) => {
        if (!el) return { top: 0, bottom: 0, left: 0, width: 0 };
        const bubble = el.firstElementChild as HTMLElement | null;
        const height = bubble?.offsetHeight ?? el.offsetHeight;
        return {
          top: el.offsetTop,
          bottom: el.offsetTop + height,
          left: el.offsetLeft + (bubble?.offsetLeft ?? 0),
          width: bubble?.offsetWidth ?? el.offsetWidth,
        };
      }),
    );
    setWordBoxes(
      rowRefs.current.map((el) => {
        if (!el) return [];
        const bubble = el.firstElementChild as HTMLElement | null;
        const bLeft = el.offsetLeft + (bubble?.offsetLeft ?? 0);
        return Array.from(el.querySelectorAll<HTMLElement>('.im-word')).map((w) => ({
          left: bLeft + w.offsetLeft,
          top: el.offsetTop + w.offsetTop,
          width: w.offsetWidth,
          height: w.offsetHeight,
        }));
      }),
    );
    if (!releasedRef.current) {
      releasedRef.current = true;
      continueRender(measureHandle);
    }
  }, [fontsLoaded, song.id, chatRows.length, measureHandle, continueRender]);

  const track = useMemo(() => {
    if (!boxes || boxes.length !== chatRows.length) return null;
    const byRow: number[] = [];
    chatRows.forEach((row, i) => {
      // Each row's target puts its bubble's bottom just above the input bar, so
      // the thread grows upward like a real conversation.
      byRow[row.rowIdx] = boxes[i].bottom - (THREAD_H - BOTTOM_PAD);
    });
    // Comment and spacer rows have no bubble: anchor them to the next bubble.
    let next = 0;
    for (let r = byRow.length - 1; r >= 0; r--) {
      if (byRow[r] === undefined) byRow[r] = next;
      else next = byRow[r];
    }
    return buildScrollTrack(byRow, (tt) => engine.activeRowAt(tt + ENTER_LEAD), 0, config.fps, config.durationSec);
  }, [boxes, chatRows, engine.activeRowAt, config.durationSec, config.fps]);

  const scroll = track?.[Math.min(track.length - 1, Math.max(0, Math.round(frame)))] ?? 0;

  // The shot: one keyframe per bubble, glided to with an ease-in / ease-out curve
  // that swings slightly past the target and settles. On top of that the camera
  // keeps drifting toward the word being typed, so it never sits still while a
  // line writes itself.
  const camTrack = useMemo(() => {
    if (!track || !boxes || !wordBoxes || boxes.length !== chatRows.length) return null;
    const move = Math.max(1, Math.round(CAM_MOVE_SEC * config.fps));
    // One keyframe per bubble: the glide lands as its first word types.
    const shots = chatRows.map((row, i) => {
      const b = boxes[i];
      const w = Math.max(1, b.width);
      const h = Math.max(1, b.bottom - b.top);
      const cx = b.left + w / 2;
      return {
        cx,
        cy: BUBBLE_BOTTOM - h / 2,
        z: Math.min(CAM_MAX_ZOOM, Math.max(1, CAM_FILL_W / w)),
        // Which way the phone leans: toward the side the bubble sits on, so the
        // screen is seen slightly from the side of whoever is talking.
        tilt: cx >= SCREEN_W / 2 ? 1 : -1,
        start: Math.max(0, Math.round(row.firstSec * config.fps) - move),
      };
    });
    if (!shots.length) return null;
    // Per-word targets, used only for the gentle in-line drift on top of the
    // bubble keyframe (never for the big transition).
    const words = chatRows.map((row, i) => {
      const b = boxes[i];
      const onsets = rowWords(row);
      const wb = wordBoxes[i] ?? [];
      if (!wb.length || wb.length !== onsets.length) {
        return [
          {
            cx: b.left + b.width / 2,
            cy: BUBBLE_BOTTOM - (b.bottom - b.top) / 2,
            start: Math.round(row.firstSec * config.fps),
          },
        ];
      }
      return wb.map((w, j) => ({
        cx: w.left + w.width / 2,
        // The active bubble rests at BUBBLE_BOTTOM, so a word's on-screen centre
        // is its offset inside that bubble, not its scroll position.
        cy: BUBBLE_BOTTOM - b.bottom + w.top + w.height / 2,
        start: Math.round(onsets[j] * config.fps),
      }));
    });

    const out: { x: number; y: number; z: number; tilt: number }[] = [];
    let idx = 0;
    let fromStart = 0;
    // Opens a fifth of the way into the first shot, so the intro push-in eases
    // out of the full-phone frame instead of sprinting from 1.0 to the close-up.
    const open = 0.2;
    const first = shots[0];
    let from = {
      cx: SCREEN_W / 2 + (first.cx - SCREEN_W / 2) * open,
      cy: CAM_FOCUS_Y + (first.cy - CAM_FOCUS_Y) * open,
      z: 1 + (first.z - 1) * open,
      tilt: first.tilt * open,
    };
    let base = from;
    // In-line drift: a slow spring toward the word being typed, so the camera
    // keeps working after it has arrived, without disturbing the glide.
    let dx = 0;
    let dy = 0;
    let vdx = 0;
    let vdy = 0;
    const dt = 1 / config.fps;
    const om = 4.5;
    const k = om * om * dt;
    const d = 2 * om * dt;
    for (let f = 0; f < track.length; f++) {
      while (idx + 1 < shots.length && f >= shots[idx + 1].start) {
        from = base;
        idx++;
        fromStart = shots[idx].start;
      }
      const cur = shots[idx];
      // A shorter intro for line one, which starts at 0:00.
      const dur = idx === 0 ? Math.max(1, Math.round(0.6 * config.fps)) : move;
      const u = Math.min(1, Math.max(0, (f - fromStart) / dur));
      const e = swing(u); // ease in + ease out + a small overshoot
      base = {
        cx: from.cx + (cur.cx - from.cx) * e,
        cy: from.cy + (cur.cy - from.cy) * e,
        z: from.z + (cur.z - from.z) * e,
        tilt: from.tilt + (cur.tilt - from.tilt) * e,
      };
      // Pull back a little at the middle of a side change: the two bubbles sit far
      // apart, so without this the camera would glide across blank white. The dip
      // widens the shot to keep the chat in frame, then pushes back in.
      const z = base.z * (1 - 0.22 * Math.sin(Math.PI * u));
      const wt = words[idx];
      let wi = 0;
      while (wi + 1 < wt.length && f >= wt[wi + 1].start) wi++;
      const tx = (wt[wi].cx - cur.cx) * WORD_FOLLOW;
      const ty = (wt[wi].cy - cur.cy) * WORD_FOLLOW;
      vdx += (tx - dx) * k - vdx * d;
      vdy += (ty - dy) * k - vdy * d;
      dx += vdx * dt;
      dy += vdy * dt;
      out.push({
        x: -((base.cx + dx) - SCREEN_W / 2) * z,
        y: -((base.cy + dy) - CAM_FOCUS_Y) * z,
        z,
        tilt: base.tilt,
      });
    }
    return out;
  }, [track, boxes, wordBoxes, chatRows, config.fps]);

  const at = Math.min(track?.length ?? 1, Math.max(0, Math.round(frame) + 1)) - 1;
  const cam = camTrack?.[at] ?? { x: 0, y: 0, z: 1, tilt: 0 };
  const prevCam = camTrack?.[Math.max(0, at - 1)] ?? cam;

  // Handheld sway on top of the glide: keeps the camera rocking left/right even
  // while a line is already framed, so the shot never freezes.
  const panX = Math.sin(t * 0.45) * 18 + Math.sin(t * 0.23) * 8;
  const panY = Math.cos(t * 0.37) * 7;
  // 3D tilt: the phone yaws toward the side the active bubble sits on (seen from
  // the side), and leans a little further as the camera follows a word along the
  // line, with a small roll and pitch so it reads as a card, not a flat crop.
  const rotY = cam.tilt * 14 - cam.x * 0.005 + Math.sin(t * 0.31) * 2.5;
  const rotX = Math.cos(t * 0.27) * 1.5;
  const rotZ = -cam.tilt * 3 + Math.sin(t * 0.55) * 0.8;

  // Letters bob once as they land, so a line types in as a small wave instead of
  // popping on. The phase is the letter's own appear time, so the wave travels
  // along the word by itself.
  const wave = (age: number) => (age <= 0 ? 0 : Math.sin(age * 16) * Math.exp(-age * 6.5) * 8);

  // Motion blur follows how fast the thread and the camera are travelling.
  const prevScroll = track?.[Math.max(0, Math.round(frame) - 1)] ?? scroll;
  const camSpeed = Math.hypot(cam.x - prevCam.x, cam.y - prevCam.y) + Math.abs(cam.z - prevCam.z) * 300;
  const blurPx = Math.max(0, Math.min(5, Math.abs(scroll - prevScroll) * 0.5 + camSpeed * 0.35) - 0.6);

  return (
    <AbsoluteFill className="im-stage" style={{ filter: blurPx > 0.15 ? 'url(#im-mblur)' : 'none' }}>
      <SongAudio file={config.audioFile} />
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <filter id="im-mblur">
          <feGaussianBlur stdDeviation={`${blurPx.toFixed(2)} ${(blurPx * 0.5).toFixed(2)}`} />
        </filter>
      </svg>

      <div
        className="im-rig"
        style={{
          transform: `translate3d(${(cam.x + panX).toFixed(2)}px, ${(cam.y + panY).toFixed(2)}px, 0) scale(${cam.z.toFixed(4)}) rotateX(${rotX.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg) rotateZ(${rotZ.toFixed(3)}deg)`,
        }}
      >
      <div className="im-band" />
      <div className="im-band-b" />
      <div className="im-status">
        <div className="im-time">9:41</div>
        <div className="im-icons">
          <Signal />
          <Wifi />
          <Battery />
        </div>
      </div>

      <div className="im-header">
        <div className="im-nav">
          <div className="im-circle">
            <svg width="20" height="34" viewBox="0 0 20 34" fill="none">
              <path d="M17 2L3 17l14 15" stroke="#007AFF" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="im-circle">
            <Play />
          </div>
        </div>
        <div className="im-avatar">{song.chatMeta.avatarLetter}</div>
        <div className="im-name">{song.chatMeta.contactName} ›</div>
        <div className="im-meta">
          iMessage
          <br />
          <span className="im-lock">
            <svg width="17" height="21" viewBox="0 0 17 21" fill="none">
              <rect x="1.2" y="8.6" width="14.6" height="11" rx="3" stroke="#8e8e93" strokeWidth="1.9" />
              <path d="M4.6 8.6V6.4a3.9 3.9 0 017.8 0v2.2" stroke="#8e8e93" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
          </span>
          Encrypted
        </div>
      </div>

      <div className="im-thread">
          <div className="im-scroll" style={{ transform: `translate3d(0, ${(-scroll).toFixed(2)}px, 0)` }}>
          <div className="im-date">Today 9:41 PM</div>

          {chatRows.map((row, i) => {
            const isAct = row.rowIdx === actIdx;
            const enterFrame = frame - Math.round((row.firstSec - ENTER_LEAD) * fps);
            const enter = enterFrame <= 0 ? 0 : spring({ frame: enterFrame, fps, config: { damping: 200 } });
            const caretIdx = row.chars.filter((c) => t >= c.tAppear).length;
            const typing = caretIdx < row.chars.length;

            // Once the next bubble starts, this one steps back so the eye (and the
            // camera) stays on the line being typed.
            const nextStart = i + 1 < chatRows.length ? chatRows[i + 1].firstSec - ENTER_LEAD : Infinity;
            const dimU = Math.min(1, Math.max(0, (t - nextStart) / 0.35));
            const dim = isAct ? 1 : 1 - 0.38 * dimU;

            return (
              <div
                key={row.rowIdx}
                className={`im-row${row.fromHer ? ' in' : ''}`}
                ref={(el) => {
                  rowRefs.current[i] = el;
                }}
                style={{
                  opacity: enter * dim,
                  transform: `translate3d(0, ${((1 - enter) * ENTER_RISE).toFixed(2)}px, 0)`,
                }}
              >
                <div className={`im-bubble${row.fromHer ? ' in' : ''}${isAct ? ' on' : ''}`}>
                  {(() => {
                    // Letters are inline-blocks so they can bob; grouping them into
                    // word wrappers keeps the browser from breaking mid-word.
                    const parts: React.ReactNode[] = [];
                    let word: { ch: string; t: number; j: number }[] = [];
                    const caret = (key: string) => (
                      <span className="im-caret" key={key} style={{ opacity: blinkOpacity(t, typing) }} />
                    );
                    const flush = () => {
                      if (!word.length) return;
                      parts.push(
                        <span className="im-word" key={`w${word[0].j}`}>
                          {word.map(({ ch, t: ta, j }) => (
                            <React.Fragment key={j}>
                              {isAct && j === caretIdx ? caret(`c${j}`) : null}
                              <span
                                className="im-ch"
                                style={{
                                  opacity: charOpacity(t, ta),
                                  transform: `translateY(${wave(t - ta).toFixed(2)}px)`,
                                }}
                              >
                                {ch}
                              </span>
                            </React.Fragment>
                          ))}
                        </span>,
                      );
                      word = [];
                    };
                    row.chars.forEach((c, j) => {
                      if (c.ch === ' ') {
                        flush();
                        if (isAct && j === caretIdx) parts.push(caret(`c${j}`));
                        parts.push(' ');
                      } else {
                        word.push({ ch: c.ch, t: c.tAppear, j });
                      }
                    });
                    flush();
                    if (isAct && caretIdx >= row.chars.length) parts.push(caret('cend'));
                    return parts;
                  })()}
                </div>
                {isAct && !row.fromHer ? <div className="im-delivered">Delivered</div> : null}
              </div>
            );
          })}
          </div>
      </div>

      <div className="im-input">
        <div className="im-plus">+</div>
        <div className="im-field">
          <span className="im-placeholder">iMessage</span>
          <svg width="26" height="38" viewBox="0 0 26 38" fill="none">
            <rect x="9" y="2" width="8" height="20" rx="4" stroke="#C7C7CC" strokeWidth="2.4" />
            <path d="M3.5 17v3a9.5 9.5 0 0019 0v-3" stroke="#C7C7CC" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M13 30v6" stroke="#C7C7CC" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
      </div>
      </div>
    </AbsoluteFill>
  );
};
