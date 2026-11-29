import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import '../../src/ideStyles.css';
import { CustomSongPayload, resolveSong, SongId } from '../../src/songRegistry';
import { blinkOpacity, buildLayout, buildScrollTrack, charOpacity } from '../shared/lyricLayout';
import { SongAudio } from '../shared/SongAudio';
import { useMonoFont } from '../shared/useMonoFont';
import './style.css';

const MAX_CHARS = 22;
const LINE_H = 54;
const PAD_X = 26;
const PAD_Y = 19;
const GAP = PAD_Y * 2 + 16; // reserve vertical padding + 16px breathing room between bubbles
const ANCHOR = 700;
const CHAT_CHAR_W = 21.6;
const RIGHT_MARGIN = 44;

// Lyrics as sent messages: one bubble per sung line, typed in, right-aligned.
export const ChatScene: React.FC<{
  readonly songId?: SongId;
  readonly customSong?: CustomSongPayload;
}> = ({ songId, customSong }) => {
  useMonoFont();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const song = resolveSong(songId, customSong);
  const { engine } = song;
  const { config, rows } = engine;
  const t = frame / fps;

  const { layout, scrollTrack, rowMeta } = useMemo(() => {
    const l = buildLayout(rows, MAX_CHARS, LINE_H, GAP, true);
    const s = buildScrollTrack(l.rowTop, engine.activeRowAt, ANCHOR, config.fps, config.durationSec);
    const meta = rows.map((row) => {
      const lines = l.lines.filter((line) => line.rowIdx === row.rowIdx);
      const maxLen = lines.reduce((a, line) => Math.max(a, line.chars.length), 0);
      let indent = 0;
      while (indent < row.chars.length && row.chars[indent].ch === ' ') indent++;
      return {
        lines,
        indent,
        width: maxLen * CHAT_CHAR_W + PAD_X * 2,
        height: lines.length * LINE_H + PAD_Y * 2,
      };
    });
    return { layout: l, scrollTrack: s, rowMeta: meta };
  }, [engine, rows, config.fps, config.durationSec]);

  const actIdx = engine.activeRowAt(t);
  const caret = engine.getSmoothCaretState(t, actIdx);
  const scroll = scrollTrack[Math.min(scrollTrack.length - 1, Math.max(0, Math.round(frame)))] ?? 0;

  const actMeta = rowMeta[actIdx];
  const actLines = actMeta?.lines ?? [];
  const total = actLines.reduce((a, l) => a + l.chars.length, 0);
  const caretIdx = Math.max(0, Math.min(caret.visibleChars - (actMeta?.indent ?? 0), total));
  let caretCol = 0;
  let caretTop = (layout.rowTop[actIdx] ?? 0) + PAD_Y;
  let acc = 0;
  for (let k = 0; k < actLines.length; k++) {
    const l = actLines[k];
    if (caretIdx <= acc + l.chars.length) {
      caretCol = (caretIdx - acc) * CHAT_CHAR_W;
      caretTop = (layout.rowTop[actIdx] ?? 0) + PAD_Y + k * LINE_H;
      break;
    }
    acc += l.chars.length;
  }

  const actLeft = 1080 - RIGHT_MARGIN - (actMeta?.width ?? 0);

  return (
    <AbsoluteFill className="chat-stage">
      <SongAudio file={config.audioFile} />

      <div className="chat-head">
        <div className="chat-avatar">{song.chatMeta.avatarLetter}</div>
        <div className="chat-who">
          <div className="chat-name">{song.title}</div>
          <div className="chat-status">{caret.isTyping ? 'typing…' : 'online'}</div>
        </div>
      </div>

      <div className="chat-body">
        <div className="chat-scroll" style={{ transform: `translate3d(0, ${(-scroll).toFixed(2)}px, 0)` }}>
          {rows.map((row, i) => {
            const meta = rowMeta[i];
            if (!meta || meta.lines.length === 0) return null;
            if (!row.def.pre && t < row.firstVocalSec - 0.35) return null;

            const isAct = i === actIdx;
            return (
              <div
                key={i}
                className={`chat-bubble${isAct ? ' on' : ''}`}
                style={{
                  top: layout.rowTop[i],
                  left: 1080 - RIGHT_MARGIN - meta.width,
                  width: meta.width,
                  height: meta.height,
                  opacity: isAct ? 1 : 0.6,
                }}
              >
                {meta.lines.map((l, k) => (
                  <div key={k} className="chat-line" style={{ top: PAD_Y + k * LINE_H }}>
                    {l.chars.map((c, j) => (
                      <span key={j} className={`ch tk-${c.cls}`} style={{ opacity: charOpacity(t, c.tAppear) }}>
                        {c.ch}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            );
          })}

          <div
            className="chat-caret"
            style={{
              left: actLeft + PAD_X + caretCol,
              top: caretTop + 6,
              opacity: blinkOpacity(t, caret.isTyping),
            }}
          />
        </div>
      </div>

      <div className="chat-foot">
        <div className="chat-input">
          <span className="chat-placeholder">message…</span>
          <span className="chat-send">↑</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
