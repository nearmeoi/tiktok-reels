"""Lyric sync audit (lirik-skill). Fails if any typed word drifts from the real vocal onset.

Usage:
  python scripts/word_timings.py public/<song>.mp3 lyrics/<song>.txt > lyrics/<song>.words.txt
  python scripts/sync_audit.py src/<song>Song.ts lyrics/<song>.txt lyrics/<song>.words.txt [tolerance=0.25]

Checks:
  1. Purity: letters typed on screen (excluding the // header) == letters of lyrics.txt.
  2. Sync: onset of each lyric word on screen vs Whisper word start (|delta| <= tolerance).
Exit code 1 when any check fails.
"""
import difflib
import re
import sys

song_ts, lyrics_txt, words_txt = sys.argv[1:4]
tol = float(sys.argv[4]) if len(sys.argv) > 4 else 0.25

norm = lambda s: re.sub(r"[^a-z]", "", s.lower())

# --- 1. on-screen letter stream with per-letter appear time (same math as lyricEngine.ts)
seg_re = re.compile(
    r"text:\s*(['\"])(.*?)\1,\s*cls:\s*'(\w+)',\s*a:\s*(-?[\d.]+),\s*b:\s*(-?[\d.]+)"
)
screen = []  # (letter, tAppear)
for m in seg_re.finditer(open(song_ts, encoding="utf-8").read()):
    text, cls, a, b = m.group(2), m.group(3), float(m.group(4)), float(m.group(5))
    if cls in ("cmt", "err", "wait", "warn"):  # header comment & ErrorLens badges are not sung
        continue
    chars = list(text)
    for k, ch in enumerate(chars):
        if ch.isalpha():
            screen.append((ch.lower(), a + (b - a) * k / max(1, len(chars))))

# --- 2. canonical lyric words -> onset on screen
lyric_words = [w for w in open(lyrics_txt, encoding="utf-8").read().split() if norm(w)]
lyric_letters = "".join(norm(w) for w in lyric_words)
screen_letters = "".join(c for c, _ in screen)
ok = True
if lyric_letters != screen_letters:
    ok = False
    i = next((i for i, (x, y) in enumerate(zip(lyric_letters, screen_letters)) if x != y),
             min(len(lyric_letters), len(screen_letters)))
    print(f"PURITY FAIL at letter {i}: lyrics '...{lyric_letters[i:i+20]}' vs screen '...{screen_letters[i:i+20]}'")

onsets, pos = [], 0
for w in lyric_words:
    onsets.append(screen[pos][1] if pos < len(screen) else float("nan"))
    pos += len(norm(w))

# --- 3. whisper words aligned to lyric words
heard = []
for line in open(words_txt, encoding="utf-8-sig"):
    parts = line.split(None, 2)
    if len(parts) == 3 and norm(parts[2]):
        heard.append((float(parts[0]), float(parts[1]), norm(parts[2])))

sm = difflib.SequenceMatcher(a=[norm(w) for w in lyric_words], b=[h[2] for h in heard], autojunk=False)
late = []
print(f"{'word':<12}{'screen':>8}{'vocal':>8}{'delta':>8}")
for blk in sm.get_matching_blocks():
    for j in range(blk.size):
        li, hi = blk.a + j, blk.b + j
        start, end, _ = heard[hi]
        onset = onsets[li]
        delta = onset - start
        # Whisper stretches a word's start back over a preceding silence: accept an onset inside a long word.
        gap_absorbed = (end - start) > 0.55 and start <= onset <= end - 0.15
        bad = abs(delta) > tol and not gap_absorbed
        flag = "  <-- LATE" if bad and delta > 0 else "  <-- EARLY" if bad else ""
        print(f"{lyric_words[li]:<12}{onset:8.2f}{start:8.2f}{delta:+8.2f}{flag}")
        if bad:
            late.append(lyric_words[li])

if late:
    ok = False
    print(f"\nSYNC FAIL: {len(late)} word(s) beyond ±{tol}s: {', '.join(late)}")
print("\nRESULT:", "PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
