import {
  CHAR_W,
  CODE_AREA_TOP,
  LineDef,
  PERSPECTIVE,
  ROW_H,
  ROWS_PAD_TOP,
  RowTransition,
  SPACER_H,
  TEXT_X0,
  TOKEN_GLOW,
  TokenClass,
} from './lyricsData';

export type PopupItem = {
  readonly ico: string;
  readonly c: 'c1' | 'c2' | 'c3';
  readonly name: string;
  readonly sig: string;
  readonly on: boolean;
};

export type PopupConfig = {
  readonly id: 1 | 2;
  readonly rowIdx: number;
  readonly showStart: number;
  readonly showEnd: number;
  readonly items: readonly PopupItem[];
};

export type IdeMeta = {
  readonly windowTitle: string;
  readonly projectName: string;
  readonly files: readonly { readonly name: string; readonly active?: boolean }[];
  readonly tabSecondary: string;
  readonly crumbs: readonly [string, string, string];
  readonly terminal: {
    readonly host: string;
    readonly path: string;
    readonly cmd: string;
    readonly infoLine: string;
    readonly warnAtSec: number;
    readonly warnLine: string;
    readonly doneAtSec: number;
  };
};

export type SongConfig = {
  readonly audioFile: string;
  readonly durationSec: number;
  readonly fps: number;
  readonly editorWidth: number;
  readonly anchorTopInCode: number;
  readonly introEndSec: number;
  readonly outroStartSec: number;
  readonly ideMeta: IdeMeta;
  readonly lines: readonly LineDef[];
  readonly rowTransitions: readonly RowTransition[];
  readonly popups: readonly PopupConfig[];
};

export type EngineChar = {
  readonly ch: string;
  readonly cls: TokenClass;
  readonly tAppear: number;
  readonly wavyId?: 'callErr';
  readonly popupId?: 1 | 2;
  readonly pairChar?: string;
  readonly pairUntil: number;
  readonly col: number;
};

export type EngineRow = {
  readonly rowIdx: number;
  readonly def: LineDef;
  readonly height: number;
  readonly rowTopInCode: number;
  readonly centerYInEditor: number;
  readonly desiredScrollY: number;
  readonly visualCenterY: number;
  readonly charCount: number;
  readonly endX: number;
  readonly popupAnchorX: number;
  readonly popupAnchorY: number;
  readonly firstVocalSec: number;
  readonly lastCharSec: number;
  readonly chars: readonly EngineChar[];
};

export type CenteredCameraPose = {
  readonly focusX: number;
  readonly focusY: number;
  readonly scale: number;
  readonly camZ: number;
  readonly rx: number;
  readonly ry: number;
  readonly rz: number;
  readonly whipSpeed: number;
  readonly scrollY: number;
};

export type SmoothCaretState = {
  readonly col: number;
  readonly glow: string;
  readonly pairChar: string | null;
  readonly pairCls: string;
  readonly visibleChars: number;
  readonly isTyping: boolean;
};

export type SongEngine = {
  readonly config: SongConfig;
  readonly rows: readonly EngineRow[];
  readonly activeRowAt: (t: number) => number;
  readonly getCameraAtFrame: (frame: number) => CenteredCameraPose;
  readonly getSmoothCaretState: (t: number, rowIdx: number) => SmoothCaretState;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

// Quintic smootherstep: zero 1st AND 2nd derivative at u=0 and u=1
const smootherstep = (a: number, b: number, t: number) => {
  if (b <= a) return t >= b ? 1 : 0;
  const u = clamp((t - a) / (b - a), 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

const expLerp = (s0: number, s1: number, u: number) =>
  Math.exp(lerp(Math.log(s0), Math.log(s1), u));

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
  scrollY: number;
};

type SpringState = { p: number; v: number };

function stepDamped(s: SpringState, target: number, omega: number, dt: number) {
  const acc = omega * omega * (target - s.p) - 2 * omega * s.v;
  s.v += acc * dt;
  s.p += s.v * dt;
}

export function buildSongEngine(config: SongConfig): SongEngine {
  let yInCode = ROWS_PAD_TOP;
  const rows: EngineRow[] = config.lines.map((def, rowIdx) => {
    const height = def.spacer ? SPACER_H : ROW_H;
    const rowTopInCode = yInCode;
    const centerYInEditor = CODE_AREA_TOP + rowTopInCode + height * 0.5;
    const desiredScrollY = Math.max(0, rowTopInCode - config.anchorTopInCode);
    const visualCenterY = centerYInEditor - desiredScrollY;
    yInCode += height;

    const chars: EngineChar[] = [];
    let col = 0;
    let popupAnchorX = TEXT_X0;
    const popupAnchorY = centerYInEditor + 38;
    let firstVocalSec = Number.POSITIVE_INFINITY;
    let lastCharSec = 0;

    def.segments.forEach((seg) => {
      const list = [...seg.text];
      const count = list.length || 1;
      if (!def.pre && seg.a >= 0 && seg.text.trim().length > 0) {
        firstVocalSec = Math.min(firstVocalSec, seg.a);
      }
      if (!def.pre && seg.b >= 0) {
        lastCharSec = Math.max(lastCharSec, seg.b);
      }
      list.forEach((ch, k) => {
        const tAppear = def.pre ? -1 : seg.a + ((seg.b - seg.a) * k) / count;
        if (seg.popupId && k === 0) {
          popupAnchorX = TEXT_X0 + col * CHAR_W - 110;
        }
        chars.push({
          ch,
          cls: seg.cls,
          tAppear,
          wavyId: seg.wavyId,
          popupId: seg.popupId,
          pairChar: k === list.length - 1 ? seg.pairChar : undefined,
          pairUntil: k === list.length - 1 ? seg.pairUntil ?? 0 : 0,
          col,
        });
        col++;
      });
    });

    if (!Number.isFinite(firstVocalSec)) {
      firstVocalSec = 0;
    }

    return {
      rowIdx,
      def,
      height,
      rowTopInCode,
      centerYInEditor,
      desiredScrollY,
      visualCenterY,
      charCount: col,
      endX: TEXT_X0 + col * CHAR_W,
      popupAnchorX,
      popupAnchorY,
      firstVocalSec,
      lastCharSec,
      chars,
    };
  });

  const firstRowIdx =
    config.rowTransitions.length > 0 ? config.rowTransitions[0].fromRow : 2;
  const maxScrollY = rows.reduce((acc, r) => Math.max(acc, r.desiredScrollY), 0);

  const activeRowAt = (t: number): number => {
    let act = firstRowIdx;
    for (const tr of config.rowTransitions) {
      if (t >= tr.tMove) {
        act = tr.toRow;
      } else {
        break;
      }
    }
    return act;
  };

  type StageWindow = {
    rowIdx: number;
    startSec: number;
    endSec: number;
    prevTransition?: RowTransition;
    nextTransition?: RowTransition;
  };

  const stages: StageWindow[] = [];
  if (config.rowTransitions.length === 0) {
    stages.push({
      rowIdx: firstRowIdx,
      startSec: config.introEndSec,
      endSec: config.outroStartSec,
    });
  } else {
    config.rowTransitions.forEach((tr, i) => {
      const startSec = i === 0 ? config.introEndSec : config.rowTransitions[i - 1].tMove;
      stages.push({
        rowIdx: tr.fromRow,
        startSec,
        endSec: tr.tMove,
        prevTransition: i === 0 ? undefined : config.rowTransitions[i - 1],
        nextTransition: tr,
      });
    });
    const lastTr = config.rowTransitions[config.rowTransitions.length - 1];
    stages.push({
      rowIdx: lastTr.toRow,
      startSec: lastTr.tMove,
      endSec: config.outroStartSec,
      prevTransition: lastTr,
    });
  }

  const rowStartPose = (row: EngineRow): RawTarget => {
    const startX = TEXT_X0 + row.def.tabs * 4 * CHAR_W + 145;
    return {
      focusX: startX,
      focusY: row.visualCenterY,
      scale: 1.92,
      rx: 10.2,
      ry: -14.2,
      rz: -3.8,
      scrollY: row.desiredScrollY,
    };
  };

  const evalStageLinePose = (stage: StageWindow, t: number): RawTarget => {
    const row = rows[stage.rowIdx];
    const rowStartX = TEXT_X0 + row.def.tabs * 4 * CHAR_W + 145;
    const rowEndX = Math.min(config.editorWidth - 360, Math.max(rowStartX + 120, row.endX - 80));

    const uLine = smootherstep(row.firstVocalSec, row.lastCharSec, t);
    let focusX = lerp(rowStartX, rowEndX, uLine);
    let focusY = row.visualCenterY;
    let scale = 1.92;
    let rx = 10.2;
    let ry = lerp(-14.2, 6.5, uLine);
    let rz = lerp(-3.8, 2.8, uLine);
    const scrollY = row.desiredScrollY;

    // Popup framing pull-out & vertical allowance (pre-lead 0.65s for 480Hz spring convergence)
    for (const p of config.popups) {
      if (p.rowIdx === stage.rowIdx) {
        const popEnv = smoothBell(
          p.showStart - 0.65,
          p.showStart - 0.12,
          p.showEnd - 0.05,
          p.showEnd + 0.35,
          t,
        );
        if (popEnv > 0) {
          const popupCenterX = row.popupAnchorX + 195;
          focusX = lerp(focusX, popupCenterX, popEnv);
          focusY += 62 * popEnv;
          scale = expLerp(scale, 1.34, popEnv);
        }
      }
    }

    // Inline badge framing (pre-lead 0.75s before line end so 480Hz spring converges before badge appears)
    if (row.def.badge && t > row.lastCharSec - 0.75) {
      const uBadge = smootherstep(row.lastCharSec - 0.75, row.lastCharSec - 0.05, t);
      focusX = lerp(focusX, Math.min(config.editorWidth - 360, row.endX + 60), uBadge);
      scale = expLerp(scale, 1.18, uBadge);
      rx = lerp(rx, 9.4, uBadge);
      ry = lerp(ry, 2.5, uBadge);
      rz = lerp(rz, 1.4, uBadge);
    } else if (stage.endSec - row.lastCharSec > 0.65 && t > row.lastCharSec + 0.08) {
      const uBreathe = smootherstep(row.lastCharSec + 0.08, stage.endSec - 0.08, t);
      scale = expLerp(scale, 1.72, uBreathe);
      rx = lerp(rx, 9.8, uBreathe);
    }

    return { focusX, focusY, scale, rx, ry, rz, scrollY };
  };

  const rawTargetAt = (t: number): RawTarget => {
    const firstRow = rows[firstRowIdx];
    const firstStart = rowStartPose(firstRow);

    if (t < config.introEndSec) {
      const u = smootherstep(0.0, config.introEndSec, t);
      return {
        focusX: lerp(580, firstStart.focusX, u),
        focusY: lerp(430, firstStart.focusY, u),
        scale: expLerp(1.38, firstStart.scale, u),
        rx: lerp(8.8, firstStart.rx, u),
        ry: lerp(9.0, firstStart.ry, u),
        rz: lerp(3.2, firstStart.rz, u),
        scrollY: lerp(0, firstStart.scrollY, u),
      };
    }

    if (t >= config.outroStartSec) {
      const lastStage = stages[stages.length - 1];
      const lastRow = rows[lastStage.rowIdx];
      const basePose = evalStageLinePose(lastStage, config.outroStartSec);
      const uEnd = smootherstep(config.outroStartSec, config.durationSec - 0.12, t);
      const outroScroll = clamp(lastRow.desiredScrollY - 80, 0, maxScrollY);
      return {
        focusX: lerp(basePose.focusX, 1020, uEnd),
        focusY: lerp(basePose.focusY, 480, uEnd),
        scale: expLerp(basePose.scale, 1.24, uEnd),
        rx: lerp(basePose.rx, 7.8, uEnd),
        ry: lerp(basePose.ry, -2.0, uEnd),
        rz: lerp(basePose.rz, 0.0, uEnd),
        scrollY: lerp(basePose.scrollY, outroScroll, uEnd),
      };
    }

    // Find current active stage
    let stage = stages[stages.length - 1];
    let stageIdx = stages.length - 1;
    for (let i = 0; i < stages.length; i++) {
      if (t < stages[i].endSec) {
        stage = stages[i];
        stageIdx = i;
        break;
      }
    }

    // Check if we are in the synchronized diagonal glide from previous stage to current stage
    if (stage.prevTransition) {
      const tr = stage.prevTransition;
      const toRow = rows[stage.rowIdx];
      const camGlideDur = Math.max(tr.glideDur, toRow.firstVocalSec - tr.tMove - 0.02);
      if (t < tr.tMove + camGlideDur) {
        const prevStage = stages[stageIdx - 1];
        const fromPose = evalStageLinePose(prevStage, tr.tMove - 0.001);
        const toPose = rowStartPose(toRow);
        const u = smootherstep(tr.tMove, tr.tMove + camGlideDur, t);
        const dip = Math.sin(Math.PI * u);
        return {
          focusX: lerp(fromPose.focusX, toPose.focusX, u),
          focusY: lerp(fromPose.focusY, toPose.focusY, u) - 16 * dip,
          scale: expLerp(fromPose.scale, toPose.scale, u) * (1 - 0.055 * dip),
          rx: lerp(fromPose.rx, toPose.rx, u),
          ry: lerp(fromPose.ry, toPose.ry, u),
          rz: lerp(fromPose.rz, toPose.rz, u),
          scrollY: lerp(fromPose.scrollY, toPose.scrollY, u),
        };
      }
    }

    return evalStageLinePose(stage, t);
  };

  // Pre-integrate 480Hz critically-damped ODE for every video frame
  const SUBSTEPS = 8;
  const totalFrames = Math.ceil(config.durationSec * config.fps) + 2;
  const t0 = rawTargetAt(0);
  const sx: SpringState = { p: t0.focusX, v: 0 };
  const sy: SpringState = { p: t0.focusY, v: 0 };
  const sls: SpringState = { p: Math.log(t0.scale), v: 0 };
  const srx: SpringState = { p: t0.rx, v: 0 };
  const sry: SpringState = { p: t0.ry, v: 0 };
  const srz: SpringState = { p: t0.rz, v: 0 };
  const sScroll: SpringState = { p: t0.scrollY, v: 0 };

  const camFrames: CenteredCameraPose[] = [];
  const dt = 1 / (config.fps * SUBSTEPS);

  for (let f = 0; f < totalFrames; f++) {
    const t = f / config.fps;
    const scale = Math.exp(sls.p);
    const camZ = PERSPECTIVE * (1 - 1 / scale);
    const speedMag = Math.hypot(sx.v, sy.v);
    const whipSpeed = clamp((speedMag - 480) / 720, 0, 1);

    const hx = Math.sin(t * 1.1) * 4.0 + Math.sin(t * 2.15) * 1.4;
    const hy = Math.cos(t * 0.85) * 3.0;
    const hrz = Math.sin(t * 0.7) * 0.25;

    camFrames.push({
      focusX: sx.p + hx,
      focusY: sy.p + hy,
      scale,
      camZ,
      rx: srx.p,
      ry: sry.p,
      rz: srz.p + hrz,
      whipSpeed,
      scrollY: sScroll.p,
    });

    for (let k = 0; k < SUBSTEPS; k++) {
      const tk = (f + (k + 0.5) / SUBSTEPS) / config.fps;
      const trg = rawTargetAt(tk);
      stepDamped(sx, trg.focusX, 7.2, dt);
      stepDamped(sy, trg.focusY, 7.2, dt);
      stepDamped(sls, Math.log(trg.scale), 5.8, dt);
      stepDamped(srx, trg.rx, 6.0, dt);
      stepDamped(sry, trg.ry, 6.0, dt);
      stepDamped(srz, trg.rz, 6.0, dt);
      stepDamped(sScroll, trg.scrollY, 7.2, dt);
    }
  }

  const getCameraAtFrame = (frame: number): CenteredCameraPose => {
    const idx = clamp(Math.round(frame), 0, camFrames.length - 1);
    return camFrames[idx];
  };

  const getSmoothCaretState = (t: number, rowIdx: number): SmoothCaretState => {
    const row = rows[rowIdx];
    if (!row || row.def.pre) {
      return {
        col: row ? row.charCount : 0,
        glow: TOKEN_GLOW.cmt,
        pairChar: null,
        pairCls: 'br',
        visibleChars: row ? row.charCount : 0,
        isTyping: false,
      };
    }

    let visibleChars = 0;
    let pairChar: string | null = null;
    let pairCls = 'br';
    let activeGlow = TOKEN_GLOW.fn;
    let continuousCol = row.def.tabs * 4;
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
        activeGlow = TOKEN_GLOW[seg.cls];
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
  };

  return {
    config,
    rows,
    activeRowAt,
    getCameraAtFrame,
    getSmoothCaretState,
  };
}
