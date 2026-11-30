import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CustomSongPayload, resolveSong, SongId } from '../../src/songRegistry';
import { blinkOpacity, buildLayout, buildScrollTrack, charOpacity } from '../shared/lyricLayout';
import { SongAudio } from '../shared/SongAudio';
import { useRoboto } from './useRoboto';
import './style.css';

const MAX_CHARS = 34;
const LINE_H = 58;
const GAP = 22;
const ANCHOR = 250;

const CLS: Record<string, string> = {
  cmt: 'cb-cmt',
  pron: 'cb-pron',
  fn: 'cb-fn',
  kw: 'cb-kw',
};

// base = one code block: header bar, line numbers, syntax-coloured lyrics, caret.
export const BaseScene: React.FC<{
  readonly fadeOutAudio?: boolean;
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
}> = ({ songId, customSong }) => {
  useRoboto();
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

  const actIdx = engine.activeRowAt(t);
  const caret = engine.getSmoothCaretState(t, actIdx);
  const scroll = scrollTrack[Math.min(scrollTrack.length - 1, Math.max(0, Math.round(frame)))] ?? 0;

  return (
    <AbsoluteFill className="cb-stage">
      <SongAudio file={config.audioFile} />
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
    </AbsoluteFill>
  );
};
