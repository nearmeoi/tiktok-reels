# Style lab

Multi-style + multi-song visual layer powered by `src/songRegistry.ts`.
Works both via its dedicated preview entry point (`styles/index.ts`, all 15 styles listed separately) and via the unified `LyricStudio` composition in `src/Root.tsx` (`{ variant, songId }`).

Two kinds of variant live here:

- **CSS variants** — wrap the real `CenteredLyricScene` in `<div class="v-<name>">` and override scoped CSS. The 3D editor, camera, and engine stay exactly as shipped.
- **Scene variants** — new components that do not use the editor at all (`flattype`, `chat`, `term`, `imessage`, `pixeldrive`). They pull song data dynamically via `getSong(songId)` from `src/songRegistry.ts` (`engine.rows`, `activeRowAt`, `getSmoothCaretState`, `plainLines`, `chatMeta`, plus the 480Hz scroll integration in `shared/lyricLayout.ts`).

## Preview & Multi-Song Rendering

```powershell
# Studio with all 15 styles listed as compositions (switch songId in props)
npx remotion studio styles/index.ts

# Or main Studio with unified LyricStudio ({ variant, songId })
npx remotion studio

# Render any song in any style (duration & fps auto-resolve via calculateMetadata)
npx remotion still styles/index.ts StyleIMessage styles/imessage/preview/nights.png --frame=540 --props='{"songId":"the-nights"}'
npx remotion render styles/index.ts StyleIMessage out/the-nights-imessage.mp4 --codec=h264 --crf=16 --props='{"songId":"the-nights"}'
npx remotion render LyricStudio out/the-nights-linecrt.mp4 --codec=h264 --crf=16 --props='{"songId":"the-nights","variant":"linecrt"}'
```

Each folder has `preview/f330.png`, `preview/f780.png`, `preview/f1194.png`, `preview/clip.mp4`, and `preview/sheet.png`. The iMessage folder also has `preview/full-nocut.mp4` — the whole 24s composition, one continuous take, for judging the close-up pans and the thread growing — plus `preview/cam-strip.png` (one frame per second).

## CSS variants

| Composition | Folder | What it changes |
|---|---|---|
| `StyleBase` | `base/` | Control — the current look, no overrides. |
| `StyleDiff` | `diff/` | Every lyric line as an added line: pinned `+` gutter rail, green active bar, desaturated lyrics, `commit 0001` copy. |
| `StyleTui` | `tui/` | All VS Code chrome removed. Flat background, terminal only. |
| `StyleTuiLine` | `tuiline/` | `tui` + `line`. |
| `StyleLine` | `line/` | Active row marked by a 2px rule instead of the highlight band. |
| `StyleMono` | `mono/` | Two accents only: pronouns and quoted words keep their hue, everything else neutral. |
| `StyleFlat` | `flat/` | Anti-neon: no band, glow, grain, dust, ambient, or LCD matrix. Chrome kept. |
| `StyleHalo` | `halo/` | Band becomes a soft blurred glow travelling with the row. |
| `StyleCrt` | `crt/` | One tight glow per glyph, no LCD matrix, scanlines + halation, heavier grain. |
| `StyleLineCrt` | `linecrt/` | `line` + `crt`. |

## Scene variants

| Composition | Folder | Idea |
|---|---|---|
| `StyleFlatType` | `flattype/` | Flat typographic lyric page: no editor, no 3D, no camera. Active line is the only bright thing; header shows track + clock, footer shows progress. |
| `StyleChat` | `chat/` | Each sung line is a sent message bubble, right-aligned, typed in. Header is a chat contact, footer an input bar. |
| `StyleTerm` | `term/` | The song is `cat december.txt` output: prompt + rule at the top, monospace lyrics, status bar at the bottom. |
| `StyleIMessage` | `imessage/` | Full-bleed iOS Messages screen: status bar, contact header ("her"), and a two-sided thread — blue outgoing bubbles on the right, grey incoming replies on the left, each with a tail. The thread grows from the bottom, "Delivered" under your own active line, iMessage input bar. Light theme, SF Pro everywhere, plain lyric text (no code syntax). |
| `StylePixelDrive` | `pixeldrive/` | Pixel-art night drive, framed like `reff/videoframe_609.png`: fixed camera, a Honda Beat scooter with its rider holds its lane while skyline, pines, lamps, a bench, and the road dashes slide past at four speeds. The scooter is a traced sprite (`scooterSprite.tsx`), not CSS boxes. Lyrics type in the sky as 5×7 bitmap glyphs. Defaults to the `mr-loverman` song. |

All scene variants share `shared/lyricLayout.ts` (word-safe wrapping + the same critically-damped 480Hz scroll), `shared/useMonoFont.ts`, and `shared/SongAudio.tsx`. `pixeldrive` loads no font at all: `pixelFont.tsx` draws its glyphs as box-shadow pixels, so every letter animates independently without a text layout pass.

## Fonts

| Family | Files | Loaded by | Used for |
|---|---|---|---|
| `JetBrainsMono` | `public/JetBrainsMono-{Regular,Bold}.ttf` | `shared/useMonoFont.ts` | lyric text in `flattype`, `chat`, `term` |
| `SF Pro Display` | `public/SF-Pro-Display-{Regular,Medium,Semibold,Bold}.otf` | `shared/useAppleFont.ts` | all of `imessage` (chrome and bubbles) |

SF Pro is Apple-licensed and not redistributable — it lives in `public/` for local renders only, so do not publish those `.otf` files with the repo.

`pixeldrive` needs no font: its type is a 5×7 bitmap in `pixeldrive/pixelFont.tsx`, drawn as `box-shadow` pixels. That keeps the pixel look exact (a vector font scaled up would still anti-alias) and lets each letter fade/rise on its own clock.

`imessage` keeps every visual knob in one place: the `STYLE SETTINGS` block at the top of `styles/imessage/style.css` (`--im-font-ui`, `--im-font-body`, `--im-blue`, `--im-bubble-max`, sizes, gaps). Change the font there and the whole screen follows.

## Findings

**Pass 1 (CSS only)**

1. **The chrome is almost never on screen.** At the `1.92x` macro zoom the viewport shows ~560px of a 2680px editor, so window bar, tabs, breadcrumbs, statusbar, and gutter are cropped out most of the video. Identity that lives in chrome is invisible.
2. **`diff` needs a real gutter**, not a pseudo-element.
3. **`tui` loses the "this is code" read** — clean, but the concept disappears.
4. **`crt` has the most visible payoff** because it alters the layer that is actually on screen.

**Pass 2 (structure)**

5. **`tui` silently moved the lyrics.** Hiding tabbar + breadcrumbs pulled `.code-area` up 136px, and `anchorTopInCode = 310` is measured from inside `.code-area`. Fixed with `margin-top: 136px`.
6. **The highlight band, not the palette, is the strongest template tell.** A 2px rule changes the character more than any colour shift.
7. **`mono` barely shows at macro zoom** — mid-line, the visible text is usually a quoted string, which keeps its amber hue.
8. **`line` is the only CSS variant that improves both with and without chrome.**

**Pass 3 (new scenes)**

9. **The editor frame itself is the reference.** Every CSS variant inherits the 3D tilt, the macro zoom, and the wobble, so they all still read as "the same video". Only removing the editor changes the silhouette.
10. **Word-safe wrapping is mandatory.** A naive `slice(maxChars)` cut `everHear` into `eve` / `rHear` and `alone` into `alon`. `buildLayout` now runs forward to the next space when the window has none.
11. **The scroll anchor is a two-part fix.** `targetAt` must not clamp at 0, otherwise early rows pin to the top and the offset double-counts. With the clamp removed, the active line lands exactly on `ANCHOR` for every scene.
12. **Scrolled-away lines need a mask**, or they collide with the fixed header (flattype) and prompt (term).
13. **`chat` and `term` keep the 4-space indent** from the source rows: it reads as code indentation in the terminal, and as a slightly odd leading gap in a chat bubble. `imessage` trims it (`buildLayout(..., trimIndent)`), because a bubble hugs its text and a stray indent just looks like a typo — the caret index subtracts the same count.
14. **`imessage` is full-bleed, not a phone mockup.** The video is already 9:16, so a bezel would only shrink the screen and add dead space. Header chrome is gray `#f7f7f7`, thread white, bubbles `#0b84ff` — the light theme is the only variant that leaves the dark-IDE palette entirely.
15. **The phone clock is frozen at 9:41** (matching the "Today 9:41 PM" label). Ticking it would advance a minute per second of video.
16. **`imessage` chrome uses real SF Pro Display**, loaded from `public/SF-Pro-Display-{Regular,Medium,Semibold,Bold}.otf` via `shared/useAppleFont.ts` (family `SF Pro Display`). Bubbles use it too. SF Pro is Apple-licensed: keep the `.otf` files out of any public repo.
17. **Proportional text kills the character-grid layout.** A proportional font has no fixed advance, so bubble width, wrapping, and caret position can no longer be derived from `charIndex * CHAR_W`. `imessage` measures each bubble's `offsetTop` from the DOM once per mount (behind `delayRender`) and places the caret inline after the last revealed character. The other scene variants still use the mono grid.
18. **`align-items: flex-end` + `width: auto` collapsed the bubbles to 149px.** In a column flex container the cross size resolved to min-content, so every bubble wrapped after ~4 characters. Explicit `width: max-content` + `max-width` fixed it.
19. **Plain lyric text needs its own timing map.** `shared/plainLyrics.ts` matches the letters of the plain line against the letters of the code-formatted segments and copies their `tAppear`, so the chat types the real words while keeping the measured word onsets. A mismatch logs a warning instead of silently drifting.
20. **The thread is a dialogue, not a monologue.** `imessage/plainLines.ts` splits the sung rows between the two sides (`FROM_HER`): blue on the right for "you", grey on the left for her. Only the text is split — the words are still the song, nothing is invented. "Delivered" is drawn for outgoing lines only, which is what iMessage does.
21. **The thread is anchored to the bottom, like a real chat.** Each row's target puts that bubble's bottom `BOTTOM_PAD` px above the input bar, so the newest line lands just above it and the older ones scroll up under the top mask. With one bubble on screen the target is negative and the thread is simply pushed down.
22. **Measuring before the font loads shifted everything by ~70px.** The first layout pass ran with fallback metrics (SF Pro arrives in a `useEffect`), so `bottoms` were taken from the wrong layout and the whole thread sat too high. `useAppleFont()` now returns `ready` and the measurement waits for it.
23. **Bubbles rise in, and the thread pushes up with them.** Each row fades and slides up 56px on a critically damped spring, starting `ENTER_LEAD` (0.25s) before its first letter. The scroll target uses the same lead, so the push-up starts with the bubble instead of after it.
24. **`#e9e9eb` incoming bubbles vanished in the video.** That is only 8% darker than white, which H.264 at 540p happily quantises away. `--im-grey` is now `#d8d8dd`, still iOS-ish but readable on a phone.
25. **The shot is a close-up that keeps moving.** `.im-rig` wraps status bar + header + thread + input bar, so the chrome scales and drifts with the chat. The camera zooms until the bubble spans the 1080 frame (`CAM_FILL_W = 940`, 70px margin each side), then keeps panning while the line types, so it visibly works instead of parking on a bubble. `transform-origin: 540px 960px` puts the pivot at the screen centre. The rig **yaws up to ±14° toward the side the active bubble sits on** (with a 3° roll, plus a little extra as the camera travels along the line), so the screen is seen from the side like a card in 3D. At this zoom the status bar and header leave the frame — that is the cost of a real close-up, and it is the point of the variant.
26. **Bubble-to-bubble transitions are keyframed, not sprung.** One keyframe per bubble (`start = firstSec*fps − 1.0s`, so the glide lands as the first letter types) and the camera walks it with `swing(u)`, an ease-in-out-back curve: it winds up ~2% backwards, eases out, swings ~4% past the target and settles. Position, zoom and lean share the curve, so a side change slides through with a small swing instead of a straight ramp. On top of the glide a slow spring (`ω = 4.5`, `WORD_FOLLOW = 0.18`) pulls the camera 18% of the way toward the word being typed, which is what keeps a framed line rocking left/right instead of freezing. Halfway through a side change the shot also **pulls back 22%** (`z * (1 - 0.22·sin(πu))`) and pushes back in: the two bubbles are far apart, so a flat glide would cross blank white. Bubbles now enter `0.5s` before their first letter so the camera never lands on an empty frame. Word boxes are measured from `.im-word` `offsetLeft/offsetTop`, and a word's on-screen `y` comes from its offset inside the bottom-anchored bubble, so the camera never chases the scroll.
27. **Letters bob once as they land.** Each `.im-ch` gets `translateY(sin(age*16) * e^(-age*6.5) * 8px)` where `age` is that letter's own time since `tAppear`, so the wave travels along the word by itself and a settled line is perfectly aligned within ~0.3s. Letters are inline-blocks grouped inside `.im-word` so the browser never breaks a word between two letters.
28. **No clamps, no side fade.** The phone page is white on white and the chrome bands bleed 600px past the screen, so a free pan/zoom can never expose a seam; that lets the active word sit dead centre even at 1.7x instead of drifting to keep the screen edge covered. The old screen-space side fade is gone because it would wash the rounded ends of the bubble that now fills the frame. Motion blur is horizontal-dominant (the pan is the fast motion), capped at 5px with a 0.6px deadzone so the spring's residual creep stays sharp.

**Pass 4 (pixel drive)**

29. **Pixel type without a font file.** `pixeldrive/pixelFont.tsx` stores each glyph as a 5×7 `#`/`.` bitmap and draws it as a `box-shadow` list (~15 shadows per letter, cached per glyph+colour). A vector font scaled up still anti-aliases at 1080p; bitmap shadows stay hard-edged. It also removes the font-load/measure race `imessage` has to manage, and gives every letter its own element for the landing wave and the caret.
30. **A fixed camera only reads as "driving" if the layers move at different speeds.** Skyline 34px/s, lamps/bench 220px/s, road dashes 420/760/1200px/s, plus a ±5% speed drift and a 1.5px scooter bob. Without the near layer the shot looks like a still with a slow backdrop.
31. **The `//` header row is not sung.** `buildLayout` lays out every engine row, including `def.pre`, whose chars have `tAppear = -1` and therefore render at full opacity. `pixeldrive` filters `pre` rows out of the lyric column, otherwise the track credit would sit in the sky above the first line.
32. **One ground line, shared by CSS.** `--treeline` (pines stand here) and `--roadline` (the curb) are variables on `.pd-stage`, and the lamps, bench, and road are all positioned from them. The scooter is 6px per sprite bit (324×252) — the same bit size as the lyric glyphs — with its tyres 24px past the curb, so it reads as riding on the road instead of parked on the verge.
33. **The 30s cut needs its own word map.** `mr-loverman.mp3` is 1:05.55–1:35.55 of the cover, so the clip opens on "I'm headed straight for the floor"; word onsets come from `scripts/word_timings.py` (faster-whisper `medium.en`), with segment ends capped at ~0.12s/letter + 0.3s so a held note does not stretch a word across two seconds. `sync_audit.py` reports `RESULT: PASS` (32 words, 0.00s delta).
34. **`rowTransitions` is what moves the cursor.** `activeRowAt` only reads `config.rowTransitions`; with an empty list every scene variant stays on row 02 forever, so all later lines render at their "not active" opacity (0.42 → 0.10) and the caret never leaves the first line. `mr-loverman` lists one transition per sung row, ~0.3s before the next row's first word.
35. **The sprite is traced, not boxed.** The first pass built the car from absolutely-positioned CSS divs; the silhouette never converged. `scooterSprite.tsx` is a 54×42 colour-coded grid: the bike half traced from the pixel reference (BOX downscale + nearest-palette + a despeckle pass for the anti-aliased edge pixels), the rider drawn over it in the same grid, and both rendered as one `box-shadow` div per colour — the same trick as the glyphs. Coarser bits beat more bits here: 6px per cell matches the lyric type, and the bike reads at phone size where a 100-wide trace turned to noise. The rider is deliberately drawn a size larger than the bike, in its own colours (cream jacket, blue jeans, orange helmet), because a traced rider at the bike's scale disappeared into the dark bodywork.
36. **The skyline needed windows, not boxes.** The far layer put 8-13 windows on a fixed 4-column grid anchored to the building's top-left, so any building wider than ~200px or taller than ~150px read as a plain box behind the pines. Windows are now precomputed per building from its own size (30x36 cells, ~45% left dark, ~14% of the rest full-bright `--skin`), once at module scope, so the per-frame cost does not grow with the window count.
37. **The headlight fails on purpose.** `beamOn(t)` walks uneven 1.1-4.5s stretches at ~54% on. It uses a small integer hash rather than `rand()`: the sin-based hash returned near-identical sequences for nearby seeds, which left the beam on for 22 of the 30 seconds. The beam is a hot core plus a cool cone, so the lamp reads as a lamp instead of a haze.
38. **The active lyric line carries a double glow.** `.pd-line.on` stacks two `drop-shadow`s (7px tight, 22px wide) instead of one soft 12px, which is what makes the typed line look lit rather than just bright.

## Multi-Song Architecture & Fixes

- **Single song registry (`src/songRegistry.ts`)**: Adding a new song once (`engine`, `fps`, `frames`, `title`, `artist`, `slug`, `plainLines`, `chatMeta`) automatically enables it across all 15 styles (`StyleRoot.tsx`) and `LyricStudio` (`src/Root.tsx`), with `calculateMetadata` updating `durationInFrames` and `fps` automatically.
- **Proportional font measurement race fixed**: `useAppleFont()` now returns `loaded: boolean`, and `IMessageScene` waits until `SF Pro Display` finishes loading before measuring bubble `offsetTop`/`offsetHeight` and releasing `delayRender`.
- **Zero-shift `"Delivered"` label**: `.im-delivered` is absolutely positioned below `.im-row` so toggling it on the active outgoing bubble never shifts row `offsetTop` measurements between frames.
- **Caret alignment in `ChatScene`**: Trims leading 4-space code indentation cleanly (subtracting indent from `caretIdx`) and fixes the double `PAD_Y` vertical offset on `.chat-caret`.

## Not covered

- Motion language beyond the scroll: the handheld wobble (`hx/hy/hrz` in `src/lyricEngine.ts`) only exists in the CSS variants, since the flat scene variants do not use the 3D camera.

## Watermark

`styles/shared/Watermark.tsx` renders `@nearmii.screen` and is mounted once in `StylePreview`, so all 15 variants carry it with no per-scene edits. `src/Root.tsx` wraps its two direct scenes (`LyricIdeScene`, `CenteredLyricScene`) by hand, since they skip `StylePreview`.

- 230px from the bottom: above TikTok's caption block, and above the chat/iMessage composers, which it covered at 88px.
- `pixel` variant draws the handle with the 5×7 glyphs on the same 6px bit grid as the pixeldrive sprite; the rest get a sans pill, because a pixel handle on a fake iMessage looks like a bug and a white handle on a white chat is invisible.
- The pixel font is uppercase only, so the pixel handle reads `@NEARMII.SCREEN`; the sans one keeps the exact case.
