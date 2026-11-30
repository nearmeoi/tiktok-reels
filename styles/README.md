# Style lab

Multi-style + multi-song visual layer powered by `src/songRegistry.ts`.
Three styles live here, and they work both through the dedicated preview entry point (`styles/index.ts`) and through the unified `LyricStudio` composition in `src/Root.tsx` (`{ variant, songId }`).

- **`base`** - the code-block variant: one `BaseScene` that draws a single rounded editor card (window dots, file name, line numbers, syntax colours, caret) and types the lyrics inside it, set in Roboto. It reuses the song engine and shared layout, and shoots the card as a close-up on the engine's sprung camera, framed on the caret as the line types. Plain lyric rows are dressed as code first (`I.Got.Toxins.In, my.Bloodstream(doubt),`), in Roboto Mono.
- **`imessage`**, **`pixeldrive`** — scene variants: components that do not use the editor at all. They pull song data via `src/songRegistry.ts` (`engine.rows`, `activeRowAt`, `getSmoothCaretState`, `plainLines`, `chatMeta`, plus the 480Hz scroll in `shared/lyricLayout.ts`).

## Preview & rendering

```powershell
# Studio with the three styles listed as compositions
npx remotion studio styles/index.ts

# Or the main Studio with the unified LyricStudio ({ variant, songId })
npx remotion studio

# Render any song in any style (duration & fps auto-resolve via calculateMetadata)
npx remotion still styles/index.ts StyleIMessage styles/imessage/preview/nights.png --frame=540 --props='{"songId":"the-nights"}'
npx remotion render styles/index.ts StylePixelDrive styles/pixeldrive/preview/final.mp4 --codec=h264 --crf=16 --pixel-format=yuv420p
npx remotion render LyricStudio out/the-nights-base.mp4 --codec=h264 --crf=16 --props='{"songId":"the-nights","variant":"base"}'
```

## Styles

| Composition | Folder | Idea |
|---|---|---|
| `StyleBase` | `base/` | One code block, shot as a close-up: `BaseScene` renders a rounded editor card (traffic-light dots, `song.lyric` file name, line numbers, token colours, blinking caret) and types the lyrics into it in Roboto Mono, with the words dressed in code punctuation. |
| `StyleIMessage` | `imessage/` | Full-bleed iOS Messages screen: status bar, contact header ("her"), and a two-sided thread — blue outgoing bubbles on the right, grey incoming replies on the left, each with a tail. The thread grows from the bottom, "Delivered" under your own active line, iMessage input bar. Light theme, SF Pro everywhere, plain lyric text (no code syntax). |
| `StylePixelDrive` | `pixeldrive/` | Pixel-art night drive, framed like `reff/videoframe_609.png`: fixed camera, a Honda Beat scooter with its rider holds its lane while skyline, pines, lamps, a bench, and the road dashes slide past at four speeds. The scooter is a traced sprite (`scooterSprite.tsx`), not CSS boxes. Lyrics type in the sky as 5×7 bitmap glyphs. Defaults to the `mr-loverman` song. |

All three share `shared/lyricLayout.ts` (word-safe wrapping + the same critically-damped 480Hz scroll) and `shared/SongAudio.tsx`. `pixeldrive` loads no font at all: `pixelFont.tsx` draws its glyphs as box-shadow pixels, so every letter animates independently without a text layout pass.

## Fonts

| Family | Files | Loaded by | Used for |
|---|---|---|---|
| `Roboto Mono` | `public/RobotoMono-Latin.woff2` | `base/useRobotoMono.ts` | all of `base` (variable 400-700, latin subset, Apache-2.0) |
| `JetBrainsMono` | `public/JetBrainsMono-{Regular,Bold}.ttf` | `shared/useMonoFont.ts` | editor chrome in the legacy `src/` scenes |
| `SF Pro Display` | `public/SF-Pro-Display-{Regular,Medium,Semibold,Bold}.otf` | `shared/useAppleFont.ts` | all of `imessage` (chrome and bubbles) |

SF Pro is Apple-licensed and not redistributable — it lives in `public/` for local renders only, so do not publish those `.otf` files with the repo.

`pixeldrive` needs no font: its type is a 5×7 bitmap in `pixeldrive/pixelFont.tsx`, drawn as `box-shadow` pixels. That keeps the pixel look exact (a vector font scaled up would still anti-alias) and lets each letter fade/rise on its own clock.

`imessage` keeps every visual knob in one place: the `STYLE SETTINGS` block at the top of `styles/imessage/style.css` (`--im-font-ui`, `--im-font-body`, `--im-blue`, `--im-bubble-max`, sizes, gaps). Change the font there and the whole screen follows.

## Findings

1. **Word-safe wrapping is mandatory.** A naive `slice(maxChars)` cut `everHear` into `eve` / `rHear` and `alone` into `alon`. `buildLayout` now runs forward to the next space when the window has none.
2. **The scroll anchor is a two-part fix.** `targetAt` must not clamp at 0, otherwise early rows pin to the top and the offset double-counts. With the clamp removed, the active line lands exactly on `ANCHOR` for every scene.
3. **`imessage` is full-bleed, not a phone mockup.** The video is already 9:16, so a bezel would only shrink the screen and add dead space. Header chrome is gray `#f7f7f7`, thread white, bubbles `#0b84ff` — the light theme is the only variant that leaves the dark-IDE palette entirely.
4. **The phone clock is frozen at 9:41** (matching the "Today 9:41 PM" label). Ticking it would advance a minute per second of video.
5. **`imessage` chrome uses real SF Pro Display**, loaded from `public/SF-Pro-Display-{Regular,Medium,Semibold,Bold}.otf` via `shared/useAppleFont.ts` (family `SF Pro Display`). Bubbles use it too. SF Pro is Apple-licensed: keep the `.otf` files out of any public repo.
6. **Proportional text kills the character-grid layout.** A proportional font has no fixed advance, so bubble width, wrapping, and caret position can no longer be derived from `charIndex * CHAR_W`. `imessage` measures each bubble's `offsetTop` from the DOM once per mount (behind `delayRender`) and places the caret inline after the last revealed character.
7. **`align-items: flex-end` + `width: auto` collapsed the bubbles to 149px.** In a column flex container the cross size resolved to min-content, so every bubble wrapped after ~4 characters. Explicit `width: max-content` + `max-width` fixed it.
8. **Plain lyric text needs its own timing map.** `shared/plainLyrics.ts` matches the letters of the plain line against the letters of the code-formatted segments and copies their `tAppear`, so the chat types the real words while keeping the measured word onsets. A mismatch logs a warning instead of silently drifting.
9. **The thread is a dialogue, not a monologue.** `imessage/plainLines.ts` splits the sung rows between the two sides (`FROM_HER`): blue on the right for "you", grey on the left for her. Only the text is split — the words are still the song, nothing is invented. "Delivered" is drawn for outgoing lines only, which is what iMessage does.
10. **The thread is anchored to the bottom, like a real chat.** Each row's target puts that bubble's bottom `BOTTOM_PAD` px above the input bar, so the newest line lands just above it and the older ones scroll up under the top mask. With one bubble on screen the target is negative and the thread is simply pushed down.
11. **Measuring before the font loads shifted everything by ~70px.** The first layout pass ran with fallback metrics (SF Pro arrives in a `useEffect`), so `bottoms` were taken from the wrong layout and the whole thread sat too high. `useAppleFont()` now returns `ready` and the measurement waits for it.
12. **Bubbles rise in, and the thread pushes up with them.** Each row fades and slides up 56px on a critically damped spring, starting `ENTER_LEAD` (0.25s) before its first letter. The scroll target uses the same lead, so the push-up starts with the bubble instead of after it.
13. **`#e9e9eb` incoming bubbles vanished in the video.** That is only 8% darker than white, which H.264 at 540p happily quantises away. `--im-grey` is now `#d8d8dd`, still iOS-ish but readable on a phone.
14. **The shot is a close-up that keeps moving.** `.im-rig` wraps status bar + header + thread + input bar, so the chrome scales and drifts with the chat. The camera zooms until the bubble spans the 1080 frame (`CAM_FILL_W = 940`, 70px margin each side), then keeps panning while the line types, so it visibly works instead of parking on a bubble. `transform-origin: 540px 960px` puts the pivot at the screen centre. The rig **yaws up to ±14° toward the side the active bubble sits on** (with a 3° roll, plus a little extra as the camera travels along the line), so the screen is seen from the side like a card in 3D. At this zoom the status bar and header leave the frame — that is the cost of a real close-up, and it is the point of the variant.
15. **Bubble-to-bubble transitions are keyframed, not sprung.** One keyframe per bubble (`start = firstSec*fps − 1.0s`, so the glide lands as the first letter types) and the camera walks it with `swing(u)`, an ease-in-out-back curve: it winds up ~2% backwards, eases out, swings ~4% past the target and settles. Position, zoom and lean share the curve, so a side change slides through with a small swing instead of a straight ramp. On top of the glide a slow spring (`ω = 4.5`, `WORD_FOLLOW = 0.18`) pulls the camera 18% of the way toward the word being typed, which is what keeps a framed line rocking left/right instead of freezing. Halfway through a side change the shot also **pulls back 22%** (`z * (1 - 0.22·sin(πu))`) and pushes back in: the two bubbles are far apart, so a flat glide would cross blank white. Bubbles now enter `0.5s` before their first letter so the camera never lands on an empty frame. Word boxes are measured from `.im-word` `offsetLeft/offsetTop`, and a word's on-screen `y` comes from its offset inside the bottom-anchored bubble, so the camera never chases the scroll.
16. **Letters bob once as they land.** Each `.im-ch` gets `translateY(sin(age*16) * e^(-age*6.5) * 8px)` where `age` is that letter's own time since `tAppear`, so the wave travels along the word by itself and a settled line is perfectly aligned within ~0.3s. Letters are inline-blocks grouped inside `.im-word` so the browser never breaks a word between two letters.
17. **No clamps, no side fade.** The phone page is white on white and the chrome bands bleed 600px past the screen, so a free pan/zoom can never expose a seam; that lets the active word sit dead centre even at 1.7x instead of drifting to keep the screen edge covered. The old screen-space side fade is gone because it would wash the rounded ends of the bubble that now fills the frame. Motion blur is horizontal-dominant (the pan is the fast motion), capped at 5px with a 0.6px deadzone so the spring's residual creep stays sharp.
18. **Pixel type without a font file.** `pixeldrive/pixelFont.tsx` stores each glyph as a 5×7 `#`/`.` bitmap and draws it as a `box-shadow` list (~15 shadows per letter, cached per glyph+colour). A vector font scaled up still anti-aliases at 1080p; bitmap shadows stay hard-edged. It also removes the font-load/measure race `imessage` has to manage, and gives every letter its own element for the landing wave and the caret.
19. **A fixed camera only reads as "driving" if the layers move at different speeds.** Skyline 34px/s, lamps/bench 220px/s, road dashes 420/760/1200px/s, plus a ±5% speed drift and a 1.5px scooter bob. Without the near layer the shot looks like a still with a slow backdrop.
20. **The `//` header row is not sung.** `buildLayout` lays out every engine row, including `def.pre`, whose chars have `tAppear = -1` and therefore render at full opacity. `pixeldrive` filters `pre` rows out of the lyric column, otherwise the track credit would sit in the sky above the first line.
21. **One ground line, shared by CSS.** `--treeline` (pines stand here) and `--roadline` (the curb) are variables on `.pd-stage`, and the lamps, bench, and road are all positioned from them. The scooter is 6px per sprite bit (324×252) — the same bit size as the lyric glyphs — with its tyres 24px past the curb, so it reads as riding on the road instead of parked on the verge.
22. **The 30s cut needs its own word map.** `mr-loverman.mp3` is 1:05.55–1:35.55 of the cover, so the clip opens on "I'm headed straight for the floor"; word onsets come from `scripts/word_timings.py` (faster-whisper `medium.en`), with segment ends capped at ~0.12s/letter + 0.3s so a held note does not stretch a word across two seconds. `sync_audit.py` reports `RESULT: PASS` (32 words, 0.00s delta).
23. **`rowTransitions` is what moves the cursor.** `activeRowAt` only reads `config.rowTransitions`; with an empty list every scene variant stays on row 02 forever, so all later lines render at their "not active" opacity (0.42 → 0.10) and the caret never leaves the first line. `mr-loverman` lists one transition per sung row, ~0.3s before the next row's first word.
24. **The sprite is traced, not boxed.** The first pass built the car from absolutely-positioned CSS divs; the silhouette never converged. `scooterSprite.tsx` is a 54×42 colour-coded grid: the bike half traced from the pixel reference (BOX downscale + nearest-palette + a despeckle pass for the anti-aliased edge pixels), the rider drawn over it in the same grid, and both rendered as one `box-shadow` div per colour — the same trick as the glyphs. Coarser bits beat more bits here: 6px per cell matches the lyric type, and the bike reads at phone size where a 100-wide trace turned to noise. The rider is deliberately drawn a size larger than the bike, in its own colours (cream jacket, blue jeans, orange helmet), because a traced rider at the bike's scale disappeared into the dark bodywork.
25. **The skyline needed windows, not boxes.** The far layer put 8-13 windows on a fixed 4-column grid anchored to the building's top-left, so any building wider than ~200px or taller than ~150px read as a plain box behind the pines. Windows are now precomputed per building from its own size (30x36 cells, ~45% left dark, ~14% of the rest full-bright `--skin`), once at module scope, so the per-frame cost does not grow with the window count.
26. **The headlight fails on purpose.** `beamOn(t)` walks uneven 1.1-4.5s stretches at ~54% on. It uses a small integer hash rather than `rand()`: the sin-based hash returned near-identical sequences for nearby seeds, which left the beam on for 22 of the 30 seconds. The beam is a hot core plus a cool cone, so the lamp reads as a lamp instead of a haze.
27. **The active lyric line carries a double glow.** `.pd-line.on` stacks two `drop-shadow`s (7px tight, 22px wide) instead of one soft 12px, which is what makes the typed line look lit rather than just bright.
28. **`base` draws its own card instead of restyling the shipped IDE.** Hiding the chrome with CSS left the camera zoomed on the caret, so only the top edge of the "code block" ever entered the frame. `BaseScene` now lays the lyrics out with `shared/lyricLayout.ts` (34 chars/line, 58px rows) in a 968x1400 card, and shoots that card **as a close-up**: the stage keeps `perspective: 1800px` with its origin at 540,840, a zero-size `.cb-cam` sits on that origin and takes `translate3d(0,0,camZ) rotateX rotateY rotateZ` from the engine's sprung pose (pitch 8.8->10.2 deg, yaw -13.9->9 deg, roll +-3.9 deg), and `.cb-plane` slides the focus point onto the origin. The scale is multiplied by 1.46 (968 vs the 1280 IDE it was tuned on = the same 75px glyphs, ~19 characters in frame), so the shot runs 2.0-2.8x.

   The camera rides the caret. Its x comes from canvas `measureText` prefix widths in Roboto Mono, the pan follows at 88%, and the pan is sprung (14 rad/s, 8 substeps) rather than `smootherstep(firstVocalSec, lastCharSec)`, because that curve restarts at column 0 on every row and on every soft wrap, which snapped the card sideways. A row change is still a ~390px jump, but the spring settles it in a quarter second; the 8.5 rad/s it started at left the caret off frame for 0.3s. `codeLyrics.ts` inserts the punctuation: a `.` chain for member access where the word takes a capital (`.Toxins`), a `,` every fourth word so the 34-char wrap has somewhere to break, parens around the last word of the row, and a trailing `,`. A `cmt` segment in the sheet becomes `// ...` and stops the chain. Rows that already carry authored punctuation (the-nights) are left untouched. The caret is no longer read from the engine's column but from the last character whose `tAppear` has passed, because the inserted punctuation changes the column count.

   The pan stops are `540/zoom + 60` from each edge so the card always covers the frame, and the gutter is 120px wide so the line numbers clear the border at 2.8x. ANCHOR = 700 parks the active row 700px down the card (12 typed lines above it) instead of at the middle, which is what keeps empty card out of the top of the shot when the camera pulls back at the intro.

   `.cb-backdrop` is a 3200px slab of card colour behind the card: the roll and pitch swing the card's corners, and without it the stage gradient showed through the wedge at the frame's edge.
29. **A line number is printed once per wrapped row, not once per display line.** `buildLayout` splits a long lyric into several display lines that all carry the same `rowIdx`; the card shows `def.ln` only where the row's first character starts (`offset === 0`), which is what an editor does with soft-wrapped lines.
30. **The card types letter by letter, not on a fixed grid.** Even in Roboto Mono the card measures real prefix widths (`canvas.measureText`) rather than assuming `caret.col * CHAR_W`, because `codeLyrics.ts` inserts punctuation into the text and the engine's column no longer matches what is on screen. The caret is placed inline after the last revealed character (last `tAppear` that has passed), so the two never drift.

## Multi-Song Architecture & Fixes

- **Single song registry (`src/songRegistry.ts`)**: Adding a new song once (`engine`, `fps`, `frames`, `title`, `artist`, `slug`, `plainLines`, `chatMeta`) automatically enables it across all three styles (`StyleRoot.tsx`) and `LyricStudio` (`src/Root.tsx`), with `calculateMetadata` updating `durationInFrames` and `fps` automatically.
- **Proportional font measurement race fixed**: `useAppleFont()` now returns `loaded: boolean`, and `IMessageScene` waits until `SF Pro Display` finishes loading before measuring bubble `offsetTop`/`offsetHeight` and releasing `delayRender`.
- **Zero-shift `"Delivered"` label**: `.im-delivered` is absolutely positioned below `.im-row` so toggling it on the active outgoing bubble never shifts row `offsetTop` measurements between frames.

## Not covered

- Motion language beyond the scroll: the handheld wobble (`hx/hy/hrz` in `src/lyricEngine.ts`) and the 3D camera live only in the legacy `src/` scenes (`LyricIdeScene`, `CenteredLyricScene`); `base` re-uses the engine's sprung pose for a close-up that rides the caret (see finding 28), and `imessage`/`pixeldrive` have their own rigs.

## Watermark

`styles/shared/Watermark.tsx` renders `@nearmii.screen` and is mounted once in `StylePreview`, so all three styles carry it with no per-scene edits. `src/Root.tsx` wraps its two direct scenes (`LyricIdeScene`, `CenteredLyricScene`) by hand, since they skip `StylePreview`.

- 230px from the bottom: above TikTok's caption block, and above the iMessage composer, which it covered at 88px.
- `pixel` variant draws the handle with the 5×7 glyphs on the same 6px bit grid as the pixeldrive sprite; the rest get a sans pill, because a pixel handle on a fake iMessage looks like a bug and a white handle on a white chat is invisible.
- The pixel font is uppercase only, so the pixel handle reads `@NEARMII.SCREEN`; the sans one keeps the exact case.
