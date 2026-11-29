"""Studio audio helper for Lyric Studio Rust backend.

Modes:
  python scripts/studio_transcribe.py peaks <audio_path> [bars=92]
  python scripts/studio_transcribe.py transcribe <audio_path> [lyrics_hint_txt]

Outputs strict JSON on stdout.
"""
import difflib
import json
import re
import subprocess
import sys

import numpy as np


def probe_duration(path: str) -> float:
    out = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            path,
        ],
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()
    return float(out)


def decode_pcm(path: str, af: str | None = None, sr: int = 16000) -> np.ndarray:
    cmd = ["ffmpeg", "-v", "error", "-i", path]
    if af:
        cmd += ["-af", af]
    else:
        cmd += ["-ac", "1"]
    cmd += ["-ar", str(sr), "-f", "f32le", "-"]
    pcm = subprocess.run(cmd, check=True, capture_output=True).stdout
    return np.frombuffer(pcm, dtype=np.float32)


def cmd_peaks(path: str, bars: int = 92) -> dict:
    dur = probe_duration(path)
    samples = decode_pcm(path, sr=8000)
    if len(samples) == 0:
        return {"durationSec": dur, "peaks": [0.2] * bars}
    chunks = np.array_split(samples, bars)
    rms = np.array([float(np.sqrt(np.mean(c * c) + 1e-12)) for c in chunks if len(c) > 0])
    hi = float(np.percentile(rms, 98)) if len(rms) else 1.0
    if hi <= 1e-6:
        hi = 1.0
    normed = [round(float(np.clip(v / hi, 0.12, 0.98)), 3) for v in rms]
    while len(normed) < bars:
        normed.append(0.15)
    return {"durationSec": round(dur, 4), "peaks": normed[:bars]}


def tighten_onset_with_rms(vocal_pcm: np.ndarray, start: float, end: float, prev_end: float) -> float:
    """Whisper often stretches a phrase-initial word backward across preceding silence.
    Tighten start to the first 40ms window where vocal-band energy rises clearly."""
    if end - start < 0.52 or start - prev_end > 0.25:
        return round(start, 3)
    sr = 16000
    i0 = max(0, int(start * sr))
    i1 = min(len(vocal_pcm), int(max(start + 0.08, end - 0.12) * sr))
    if i1 - i0 < 1200:
        return round(start, 3)
    hop = 640  # 40ms
    dbs = []
    times = []
    for pos in range(i0, i1 - hop, hop):
        seg = vocal_pcm[pos : pos + hop]
        db = 20.0 * np.log10(float(np.sqrt(np.mean(seg * seg))) + 1e-9)
        dbs.append(db)
        times.append(pos / sr)
    if not dbs:
        return round(start, 3)
    peak_db = max(dbs)
    floor_db = min(dbs)
    if peak_db - floor_db < 5.5:
        return round(start, 3)
    thresh = peak_db - 6.5
    for t_val, db in zip(times, dbs):
        if db >= thresh:
            return round(max(start, min(t_val, end - 0.16)), 3)
    return round(start, 3)


def norm_word(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def auto_group_lines(words: list[dict]) -> list[dict]:
    if not words:
        return []
    lines: list[list[dict]] = []
    cur: list[dict] = []
    for i, w in enumerate(words):
        if cur:
            gap = w["start"] - cur[-1]["end"]
            prev_txt = cur[-1]["word"]
            ended_punct = prev_txt.endswith((".", "?", "!"))
            comma_break = prev_txt.endswith((",", ";")) and len(cur) >= 5 and gap >= 0.12
            long_line = len(cur) >= 8 and gap >= 0.10
            hard_cap = len(cur) >= 10
            if gap >= 0.36 or ended_punct or comma_break or long_line or hard_cap:
                lines.append(cur)
                cur = []
        cur.append(w)
    if cur:
        lines.append(cur)

    return [
        {
            "text": " ".join(x["word"] for x in grp),
            "words": grp,
        }
        for grp in lines
    ]


def align_hint_lines(hint_lines: list[str], heard: list[dict], dur: float) -> tuple[list[dict], float]:
    flat_tokens: list[tuple[int, str]] = []
    for li, line in enumerate(hint_lines):
        for tok in line.split():
            if norm_word(tok):
                flat_tokens.append((li, tok))

    if not flat_tokens:
        return [], 0.0

    a_norm = [norm_word(t[1]) for t in flat_tokens]
    b_norm = [norm_word(h["word"]) for h in heard]

    sm = difflib.SequenceMatcher(a=a_norm, b=b_norm, autojunk=False)
    matched: dict[int, tuple[float, float]] = {}
    max_drift = 0.0
    for blk in sm.get_matching_blocks():
        for j in range(blk.size):
            ai, bi = blk.a + j, blk.b + j
            matched[ai] = (heard[bi]["start"], heard[bi]["end"])

    n = len(flat_tokens)
    assigned: list[tuple[float, float]] = [(0.0, 0.0)] * n

    # Interpolate unmatched words cleanly between surrounding matched anchors
    idx = 0
    while idx < n:
        if idx in matched:
            assigned[idx] = matched[idx]
            idx += 1
            continue
        j = idx
        while j < n and j not in matched:
            j += 1
        left_t = assigned[idx - 1][1] if idx > 0 else (heard[0]["start"] if heard else 0.35)
        right_t = matched[j][0] if j < n else (heard[-1]["end"] if heard else max(0.8, dur - 0.4))
        if right_t <= left_t + 0.08 * (j - idx):
            right_t = min(dur - 0.1, left_t + 0.24 * (j - idx))
        span = max(0.08, right_t - left_t)
        cnt = j - idx
        for k in range(cnt):
            ws = left_t + span * (k / cnt)
            we = left_t + span * ((k + 0.92) / cnt)
            assigned[idx + k] = (round(ws, 3), round(max(ws + 0.06, we), 3))
        idx = j

    for ai, ( mh_s, _ ) in matched.items():
        max_drift = max(max_drift, abs(assigned[ai][0] - mh_s))

    by_line: list[list[dict]] = [[] for _ in hint_lines]
    for (li, tok), (ws, we) in zip(flat_tokens, assigned):
        by_line[li].append({"start": round(ws, 3), "end": round(max(ws + 0.05, we), 3), "word": tok})

    out_lines = []
    for line_txt, wlist in zip(hint_lines, by_line):
        if wlist:
            out_lines.append({"text": line_txt, "words": wlist})
    return out_lines, round(max_drift, 3)


def cmd_transcribe(audio_path: str, hint_path: str | None = None) -> dict:
    from faster_whisper import WhisperModel

    dur = probe_duration(audio_path)
    hint_lines: list[str] = []
    prompt = None
    if hint_path:
        with open(hint_path, encoding="utf-8") as f:
            hint_lines = [ln.strip() for ln in f if ln.strip()]
        if hint_lines:
            prompt = " ".join(hint_lines)

    whisper_pcm = decode_pcm(
        audio_path,
        af="pan=mono|c0=0.5*c0+0.5*c1,highpass=f=200,lowpass=f=4000,dynaudnorm",
        sr=16000,
    )
    raw_vocal_pcm = decode_pcm(
        audio_path,
        af="pan=mono|c0=0.5*c0+0.5*c1,highpass=f=300,lowpass=f=3400",
        sr=16000,
    )

    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(
        whisper_pcm,
        language="en",
        word_timestamps=True,
        vad_filter=False,
        beam_size=5,
        temperature=0.0,
        no_speech_threshold=None,
        initial_prompt=prompt,
        condition_on_previous_text=False,
    )

    heard: list[dict] = []
    prev_end = 0.0
    for seg in segments:
        if not seg.words:
            continue
        for w in seg.words:
            txt = w.word.strip()
            if not txt or not norm_word(txt):
                continue
            s = tighten_onset_with_rms(raw_vocal_pcm, float(w.start), float(w.end), prev_end)
            e = round(max(s + 0.06, float(w.end)), 3)
            heard.append({"start": s, "end": e, "word": txt})
            prev_end = e

    if hint_lines:
        lines, max_drift = align_hint_lines(hint_lines, heard, dur)
    else:
        lines = auto_group_lines(heard)
        max_drift = 0.02

    return {
        "durationSec": round(dur, 4),
        "maxDriftSec": max_drift,
        "words": heard,
        "lines": lines,
    }


def main() -> None:
    mode = sys.argv[1]
    if mode == "peaks":
        bars = int(sys.argv[3]) if len(sys.argv) > 3 else 92
        res = cmd_peaks(sys.argv[2], bars)
    elif mode == "transcribe":
        hint = sys.argv[3] if len(sys.argv) > 3 else None
        res = cmd_transcribe(sys.argv[2], hint)
    else:
        raise SystemExit(f"Unknown mode: {mode}")
    sys.stdout.write(json.dumps(res, ensure_ascii=False))


if __name__ == "__main__":
    main()
