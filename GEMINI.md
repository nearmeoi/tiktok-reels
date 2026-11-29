# GEMINI.md — Remotion Pure-Lyric IDE Project

Gunakan skill utama workspace **`lirik-skill`** ([SKILL.md](../.agents/skills/lirik-skill/SKILL.md)) untuk semua komposisi di project Remotion ini (`60fps`, `1080×1920`, continuous one-take 3D Dark IDE).

## Ringkasan Arsitektur Project
- `src/lyricEngine.ts` — Engine reusable: layout baris, perhitungan `scrollY` terpusat (`anchorTopInCode = 310`), simulator ODE 480Hz teredam kritis, dan kurva kursor kontinu.
- `src/CenteredLyricScene.tsx` — Komponen scene generik dengan centered auto-scroll (`.code-area-masked` + `.code-scroll`), kompensasi `scrollY` pada `.intellisense` 3D, serta blink otomatis saat jeda vokal.
- `src/<song>Song.ts` — Konfigurasi lagu (`SongConfig`) berisi audio MP3, durasi tepat, `rowTransitions`, `popups`, dan lirik murni 1 baris = 1 baris editor.
- `src/songRegistry.ts` — Registry tunggal semua lagu (`engine`, `frames`, `fps`, `plainLines`, `chatMeta`) yang langsung menghubungkan lagu baru ke `CenteredLyricScene`, `LyricStudio`, dan seluruh 14 varian style di `styles/`.
- `src/Root.tsx` & `styles/StyleRoot.tsx` — Registrasi komposisi Remotion dengan `calculateMetadata` dan prop serializable (`songId`, `variant`; jangan pernah menaruh method/fungsi di `defaultProps`).
- `scripts/word_timings.py` & `scripts/sync_audit.py` — Pengukuran timestamp kata otomatis via `faster-whisper` lokal dan gerbang audit sinkronisasi wajib (`RESULT: PASS`, toleransi ±0.25s + cek kemurnian lirik terhadap `lyrics/<song>.txt`) sebelum render.
- `studio-ui/` — UI aplikasi wajib bersih: **dilarang** memakai titik status + teks (`● Fetch`), pecahan langkah (`1/4`), atau pemisah titik tengah (`·` seperti `1 / 4 · Audio`, `All · 14`).
- `GEMINI.md` root — Lihat [GEMINI.md](../GEMINI.md) untuk daftar aturan lengkap.
