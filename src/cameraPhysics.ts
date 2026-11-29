import {
  CHAR_W,
  PERSPECTIVE,
  ROW_LAYOUT,
  TEXT_X0,
} from './lyricsData';

export type CameraPose = {
  readonly focusX: number;
  readonly focusY: number;
  readonly scale: number;
  readonly camZ: number;
  readonly rx: number;
  readonly ry: number;
  readonly rz: number;
  readonly whipSpeed: number;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// Quintic smootherstep: zero 1st AND 2nd derivative at u=0 and u=1 (silky ease-in & ease-out)
const smootherstep = (a: number, b: number, t: number) => {
  const u = clamp((t - a) / (b - a), 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

// Logarithmic zoom interpolation so optical magnification rate is constant in perceptual space
const expLerp = (s0: number, s1: number, u: number) =>
  Math.exp(lerp(Math.log(s0), Math.log(s1), u));

// Smooth bell envelope: 0 -> 1 over [a0, a1], hold 1 over [a1, b0], 1 -> 0 over [b0, b1]
const smoothBell = (a0: number, a1: number, b0: number, b1: number, t: number) => {
  if (t <= a0 || t >= b1) return 0;
  if (t < a1) return smootherstep(a0, a1, t);
  if (t > b0) return 1 - smootherstep(b0, b1, t);
  return 1;
};

type RawTarget = {
  focusX: number;
  focusY: number;
  scale: number;
  rx: number;
  ry: number;
  rz: number;
};

// Synchronized phrase-level camera target across full 30s
// Camera moves to next row at exact ROW_TRANSITIONS tMove timestamps (6.75s, 11.70s, 14.92s, 22.65s).
function rawTargetAt(t: number): RawTarget {
  const r2 = ROW_LAYOUT[2];
  const r3 = ROW_LAYOUT[3];
  const r4 = ROW_LAYOUT[4];
  const r5 = ROW_LAYOUT[5];
  const r7 = ROW_LAYOUT[7];

  const r2StartX = TEXT_X0 + 150;                    // 510
  const r2EndX = r2.endX - 55;                       // ~966
  const r3WaitX = TEXT_X0 + 185;                     // 545
  const r3EndX = r3.endX - 85;                       // ~1389
  const r4WaitX = TEXT_X0 + 185;                     // 545
  const r4EndX = r4.endX - 75;                       // ~1300
  const r5WaitX = TEXT_X0 + 8 * CHAR_W + 70;         // ~708
  const r5EndX = r5.endX - 85;                       // ~1612
  const r7StartX = TEXT_X0 + 150;                    // 510
  const r7EndX = r7.endX - 95;                       // ~1970

  if (t < 2.85) {
    // 0.00s - 2.85s: Wide angled establish -> silky 3D orbit & macro zoom-in to Line 03
    const u = smootherstep(0.0, 2.85, t);
    return {
      focusX: lerp(680, r2StartX, u),
      focusY: lerp(440, r2.centerYInEditor, u),
      scale: expLerp(1.08, 1.92, u),
      rx: lerp(8.5, 10.2, u),
      ry: lerp(12.0, -14.0, u),
      rz: lerp(4.5, -3.8, u),
    };
  }

  if (t < 4.70) {
    // 2.85s - 4.70s: Macro sweep across Line 03 + Popup #1 framing
    const u = smootherstep(2.95, 4.68, t);
    const popEnv = smoothBell(3.96, 4.18, 4.44, 4.68, t);
    return {
      focusX: lerp(r2StartX, r2EndX, u) + 125 * popEnv,
      focusY: r2.centerYInEditor + 58 * popEnv,
      scale: expLerp(1.92, 1.48, popEnv),
      rx: 10.2,
      ry: lerp(-14.0, 2.5, u),
      rz: lerp(-3.8, 1.8, u),
    };
  }

  if (t < 6.75) {
    // 4.70s - 6.75s: Hold on Line 03 end + "! ringing... no answer" while cursor blinks at ")?|"
    const u = smootherstep(4.70, 5.55, t);
    return {
      focusX: lerp(r2EndX, r2.endX + 100, u),
      focusY: r2.centerYInEditor,
      scale: expLerp(1.92, 1.50, u),
      rx: lerp(10.2, 9.6, u),
      ry: lerp(2.5, 6.5, u),
      rz: lerp(1.8, 3.0, u),
    };
  }

  if (t < 7.45) {
    // 6.75s - 7.45s: Synchronized Move #1 — Camera + Cursor glide together down-left to Line 04
    const u = smootherstep(6.75, 7.42, t);
    const dip = Math.sin(Math.PI * u);
    return {
      focusX: lerp(r2.endX + 100, r3WaitX, u),
      focusY: lerp(r2.centerYInEditor, r3.centerYInEditor, u),
      scale: expLerp(1.50, 1.92, u) * (1 - 0.06 * dip),
      rx: lerp(9.6, 10.2, u),
      ry: lerp(6.5, -14.5, u),
      rz: lerp(3.0, -3.8, u),
    };
  }

  if (t < 11.70) {
    // 7.45s - 11.70s: Macro sweep across Line 04 [7.45..9.18] + 2.52s blink hold at '"the phone")?|'
    const uLine = smootherstep(7.45, 9.18, t);
    const uBreathe = smootherstep(9.25, 11.40, t);
    return {
      focusX: lerp(r3WaitX, r3EndX, uLine) - 50 * uBreathe,
      focusY: r3.centerYInEditor,
      scale: expLerp(1.92, 1.72, uBreathe),
      rx: lerp(10.2, 9.8, uBreathe),
      ry: lerp(lerp(-14.5, 6.5, uLine), 5.5, uBreathe),
      rz: lerp(lerp(-3.8, 2.8, uLine), 2.4, uBreathe),
    };
  }

  if (t < 12.42) {
    // 11.70s - 12.42s: Synchronized Move #2 — Camera + Cursor glide together down-left to Line 05
    const u = smootherstep(11.70, 12.38, t);
    const dip = Math.sin(Math.PI * u);
    return {
      focusX: lerp(r3EndX - 50, r4WaitX, u),
      focusY: lerp(r3.centerYInEditor, r4.centerYInEditor, u),
      scale: expLerp(1.72, 1.92, u) * (1 - 0.06 * dip),
      rx: lerp(9.8, 10.2, u),
      ry: lerp(5.5, -14.5, u),
      rz: lerp(2.4, -3.8, u),
    };
  }

  if (t < 14.92) {
    // 12.42s - 14.92s: Macro sweep across Line 05 ("and.i.use(\"this holiday\")") + brief blink hold
    const uLine = smootherstep(12.45, 14.45, t);
    return {
      focusX: lerp(r4WaitX, r4EndX, uLine),
      focusY: r4.centerYInEditor,
      scale: 1.92,
      rx: 10.2,
      ry: lerp(-14.5, 6.0, uLine),
      rz: lerp(-3.8, 2.6, uLine),
    };
  }

  if (t < 15.44) {
    // 14.92s - 15.44s: Synchronized Move #3 — Camera + Cursor glide together down-left to 2-tab Line 06
    const u = smootherstep(14.92, 15.42, t);
    const dip = Math.sin(Math.PI * u);
    return {
      focusX: lerp(r4EndX, r5WaitX, u),
      focusY: lerp(r4.centerYInEditor, r5.centerYInEditor, u),
      scale: expLerp(1.92, 1.92, u) * (1 - 0.05 * dip),
      rx: 10.2,
      ry: lerp(6.0, -14.0, u),
      rz: lerp(2.6, -3.6, u),
    };
  }

  if (t < 22.65) {
    // 15.44s - 22.65s: Macro sweep across Line 06 [15.45..18.55] + 4.10s drum-break blink hold [18.55..22.65]
    const uLine = smootherstep(15.45, 18.55, t);
    const uFloat = smootherstep(18.70, 22.20, t);
    return {
      focusX: lerp(r5WaitX, r5EndX, uLine) - 125 * uFloat,
      focusY: r5.centerYInEditor - 40 * uFloat,
      scale: expLerp(1.92, 1.48, uFloat),
      rx: lerp(10.2, 9.4, uFloat),
      ry: lerp(lerp(-14.0, 7.0, uLine), 4.0, uFloat),
      rz: lerp(lerp(-3.6, 3.0, uLine), 1.8, uFloat),
    };
  }

  if (t < 23.62) {
    // 22.65s - 23.62s: Synchronized Move #4 — Camera + Cursor dive across spacer to Verse 02 (Line 08)
    const u = smootherstep(22.65, 23.55, t);
    const dip = Math.sin(Math.PI * u);
    return {
      focusX: lerp(r5EndX - 125, r7StartX, u),
      focusY: lerp(r5.centerYInEditor - 40, r7.centerYInEditor, u),
      scale: expLerp(1.48, 1.92, u) * (1 - 0.07 * dip),
      rx: lerp(9.4, 10.2, u),
      ry: lerp(4.0, -15.0, u),
      rz: lerp(1.8, -4.0, u),
    };
  }

  // 23.62s - 30.00s: Line 08 long macro sweep + Popup #2 + Grand Hero Pull-Back Finale
  const uLine = smootherstep(23.65, 27.68, t);
  const pop2Env = smoothBell(23.90, 24.08, 24.34, 24.54, t);
  const linePose: RawTarget = {
    focusX: lerp(r7StartX, r7EndX, uLine) + 115 * pop2Env,
    focusY: r7.centerYInEditor + 56 * pop2Env,
    scale: expLerp(1.92, 1.50, pop2Env),
    rx: 10.2,
    ry: lerp(-15.0, 7.5, uLine),
    rz: lerp(-4.0, 3.2, uLine),
  };

  if (t <= 27.95) {
    return linePose;
  }

  const uEnd = smootherstep(27.95, 29.60, t);
  return {
    focusX: lerp(linePose.focusX, 1185, uEnd),
    focusY: lerp(linePose.focusY, 650, uEnd),
    scale: expLerp(linePose.scale, 0.54, uEnd),
    rx: lerp(linePose.rx, 4.5, uEnd),
    ry: lerp(linePose.ry, -2.5, uEnd),
    rz: lerp(linePose.rz, 0.0, uEnd),
  };
}

// ------------------------------------------------------------------ 480Hz 2nd-order critically damped simulator
type SpringState = { p: number; v: number };

function stepDamped(s: SpringState, target: number, omega: number, dt: number) {
  const acc = omega * omega * (target - s.p) - 2 * omega * s.v;
  s.v += acc * dt;
  s.p += s.v * dt;
}

const FPS = 60;
const SUBSTEPS = 8; // 480Hz integration
const TOTAL_FRAMES = 30 * FPS + 1;

export const CAM_FRAMES: readonly CameraPose[] = (() => {
  const t0 = rawTargetAt(0);
  const sx: SpringState = { p: t0.focusX, v: 0 };
  const sy: SpringState = { p: t0.focusY, v: 0 };
  const sls: SpringState = { p: Math.log(t0.scale), v: 0 };
  const srx: SpringState = { p: t0.rx, v: 0 };
  const sry: SpringState = { p: t0.ry, v: 0 };
  const srz: SpringState = { p: t0.rz, v: 0 };

  const frames: CameraPose[] = [];
  const dt = 1 / (FPS * SUBSTEPS);

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const scale = Math.exp(sls.p);
    const camZ = PERSPECTIVE * (1 - 1 / scale);
    const speedMag = Math.hypot(sx.v, sy.v);
    const whipSpeed = clamp((speedMag - 480) / 720, 0, 1);

    // Subtle organic handheld breath
    const hx = Math.sin(t * 1.1) * 4.5 + Math.sin(t * 2.15) * 1.6;
    const hy = Math.cos(t * 0.85) * 3.5;
    const hrz = Math.sin(t * 0.7) * 0.3;

    frames.push({
      focusX: sx.p + hx,
      focusY: sy.p + hy,
      scale,
      camZ,
      rx: srx.p,
      ry: sry.p,
      rz: srz.p + hrz,
      whipSpeed,
    });

    for (let k = 0; k < SUBSTEPS; k++) {
      const tk = (f + (k + 0.5) / SUBSTEPS) / FPS;
      const trg = rawTargetAt(tk);
      stepDamped(sx, trg.focusX, 7.2, dt);
      stepDamped(sy, trg.focusY, 7.2, dt);
      stepDamped(sls, Math.log(trg.scale), 5.8, dt);
      stepDamped(srx, trg.rx, 6.0, dt);
      stepDamped(sry, trg.ry, 6.0, dt);
      stepDamped(srz, trg.rz, 6.0, dt);
    }
  }

  return frames;
})();

export function getCameraAtFrame(frame: number): CameraPose {
  const idx = clamp(Math.round(frame), 0, CAM_FRAMES.length - 1);
  return CAM_FRAMES[idx];
}

// Smooth continuous caret column trajectory per row
export function getSmoothCaretState(t: number, rowIdx: number): {
  col: number;
  glow: string;
  pairChar: string | null;
  pairCls: string;
  visibleChars: number;
  isTyping: boolean;
} {
  const row = ROW_LAYOUT[rowIdx];
  if (!row || row.def.pre) {
    return {
      col: row ? row.charCount : 0,
      glow: '#697399',
      pairChar: null,
      pairCls: 'br',
      visibleChars: row ? row.charCount : 0,
      isTyping: false,
    };
  }

  let visibleChars = 0;
  let pairChar: string | null = null;
  let pairCls = 'br';
  let activeGlow = '#7dcfff';
  let continuousCol = 0;
  let isTyping = false;

  let charCursor = 0;
  for (const seg of row.def.segments) {
    const len = [...seg.text].length;
    if (t >= seg.a) {
      const segProgress = seg.b > seg.a ? clamp((t - seg.a) / (seg.b - seg.a), 0, 1) : 1;
      continuousCol = charCursor + segProgress * len;
      if (t <= seg.b && seg.text.trim().length > 0) {
        isTyping = true;
      }
      activeGlow =
        seg.cls === 'kw'
          ? '#c792ea'
          : seg.cls === 'pron'
          ? '#f7768e'
          : seg.cls === 'str'
          ? '#f0c674'
          : seg.cls === 'q'
          ? '#7fdbca'
          : seg.cls === 'br'
          ? '#e5c07b'
          : '#7dcfff';
    }
    charCursor += len;
  }

  for (const ch of row.chars) {
    if (t >= ch.tAppear) {
      visibleChars++;
      if (ch.pairChar) {
        if (t < ch.pairUntil) {
          pairChar = ch.pairChar;
          pairCls = ch.cls;
        } else {
          pairChar = null;
        }
      }
    }
  }

  return {
    col: continuousCol,
    glow: activeGlow,
    pairChar,
    pairCls,
    visibleChars,
    isTyping,
  };
}
