import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import '../../src/ideStyles.css';
import { CustomSongPayload, resolveSong, SongId } from '../../src/songRegistry';
import { blinkOpacity, buildLayout, buildScrollTrack, charOpacity } from '../shared/lyricLayout';
import { SongAudio } from '../shared/SongAudio';
import { useMonoFont } from '../shared/useMonoFont';
import './style.css';

const MAX_CHARS = 34;
const LINE_H = 52;
const GAP = 14;
const ANCHOR = 860;
const CHAR = 24;
const PAD = 46;

// Full-bleed shell: the song is just `cat` output. Flat, no editor, no camera.
export const TermScene: React.FC<{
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

  const { layout, scrollTrack, sungCount } = useMemo(() => {
    const l = buildLayout(engine.rows, MAX_CHARS, LINE_H, GAP);
    const s = buildScrollTrack(l.rowTop, engine.activeRowAt, ANCHOR, config.fps, config.durationSec);
    const count = engine.rows.filter((r) => !r.def.pre && !r.def.spacer && r.chars.length > 0).length;
    return { layout: l, scrollTrack: s, sungCount: count };
  }, [engine, config.fps, config.durationSec]);

  const actIdx = engine.activeRowAt(t);
  const caret = engine.getSmoothCaretState(t, actIdx);
  const scroll = scrollTrack[Math.min(scrollTrack.length - 1, Math.max(0, Math.round(frame)))] ?? 0;

  const actLines = layout.lines.filter((l) => l.rowIdx === actIdx);
  const total = actLines.reduce((a, l) => a + l.chars.length, 0);
  const caretIdx = Math.min(caret.visibleChars, total);
  let caretCol = 0;
  let caretTop = 0;
  let acc = 0;
  for (const l of actLines) {
    if (caretIdx <= acc + l.chars.length) {
      caretCol = (caretIdx - acc) * CHAR;
      caretTop = l.top;
      break;
    }
    acc += l.chars.length;
  }

  const term = config.ideMeta.terminal;
  const shortPath = term.path.replace(/\s*\(.*\)$/, '');
  const txtFile = `${song.slug}.txt`;

  return (
    <AbsoluteFill className="term-stage">
      <SongAudio file={config.audioFile} />

      <div className="term-top">
        <div className="term-prompt">
          <span className="term-user">{term.host}</span>
          <span className="term-path"> {shortPath}</span>
          <span className="term-dollar"> $ </span>
          <span className="term-cmd">cat {txtFile}</span>
        </div>
        <div className="term-rule" />
      </div>

      <div className="term-body">
        <div className="term-scroll" style={{ transform: `translate3d(0, ${(-scroll).toFixed(2)}px, 0)` }}>
          {layout.lines.map((l, i) => {
            const isAct = l.rowIdx === actIdx && t >= config.introEndSec;
            const op = isAct ? 1 : 0.42;
            return (
              <div key={i} className={`term-line${isAct ? ' on' : ''}`} style={{ top: l.top, left: PAD, opacity: op }}>
                {l.chars.map((c, k) => (
                  <span key={k} className={`ch tk-${c.cls}`} style={{ opacity: charOpacity(t, c.tAppear) }}>
                    {c.ch}
                  </span>
                ))}
              </div>
            );
          })}

          <div
            className="term-caret"
            style={{ left: PAD + caretCol, top: caretTop + 8, opacity: blinkOpacity(t, caret.isTyping) }}
          />
        </div>
      </div>

      <div className="term-foot">
        <span>{txtFile}</span>
        <span>{sungCount} lines · pure lyric</span>
        <span className="term-live">● {t < config.outroStartSec ? 'playing' : 'eof'}</span>
      </div>
    </AbsoluteFill>
  );
};
