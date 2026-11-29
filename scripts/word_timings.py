"""Word-level vocal timestamps for lyric sync (lirik-skill).

Usage: python scripts/word_timings.py public/<song>.mp3 [lyrics.txt] [model]
Prints every sung word with start/end seconds (same t=0 as the MP3 Remotion plays).
- Audio decoded with ffmpeg (avoids PyAV version mismatches).
- Vocal-focus filter (center channel + 200-4000Hz band) so dense pop-punk mixes are not skipped.
- Optional lyrics.txt is fed as initial_prompt to guide recognition of the known words.
"""
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

audio_path = sys.argv[1]
lyrics_path = sys.argv[2] if len(sys.argv) > 2 else None
model_name = sys.argv[3] if len(sys.argv) > 3 else "small.en"

prompt = None
if lyrics_path:
    with open(lyrics_path, encoding="utf-8") as f:
        prompt = " ".join(line.strip() for line in f if line.strip())

pcm = subprocess.run(
    [
        "ffmpeg", "-v", "error", "-i", audio_path,
        "-af", "pan=mono|c0=0.5*c0+0.5*c1,highpass=f=200,lowpass=f=4000,dynaudnorm",
        "-ar", "16000", "-f", "f32le", "-",
    ],
    check=True,
    capture_output=True,
).stdout
audio = np.frombuffer(pcm, dtype=np.float32)

model = WhisperModel(model_name, device="cpu", compute_type="int8")
segments, _ = model.transcribe(
    audio,
    language="en",
    word_timestamps=True,
    vad_filter=False,
    beam_size=5,
    temperature=0.0,
    no_speech_threshold=None,
    initial_prompt=prompt,
    condition_on_previous_text=False,
)
for seg in segments:
    for w in seg.words:
        print(f"{w.start:7.2f} {w.end:7.2f}  {w.word.strip()}")
