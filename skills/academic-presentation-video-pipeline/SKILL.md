---
name: academic-presentation-video-pipeline
description: Produce deterministic, publication-grade 1080p@30fps academic presentation videos from HTML/CSS/Canvas stages rendered frame-by-frame via headless Chrome CDP, paired with official vector-logo motion intros, local open-weight voice cloning (Qwen3-TTS) with natural breath-aware mastering, cue-locked harmonic SFX, expressive pixel-art presenter compositing, and drift-free WAV-decoded FFmpeg assembly with synchronized SRT/VTT subtitles. Use when creating conference talks, course capstone videos, or interactive research walkthroughs without fragile screen recording.
---

# Deterministic Academic Presentation Video Pipeline

Original workflow developed and verified in EviBound-T+ (`9m35s`, `1920x1080 @ 30fps`, `50` synchronized subtitle cues, `0` FFmpeg decode errors).

## 1. Narrative & Scene Architecture

Structure technical presentation videos around crisp, evidence-backed beats rather than reading slides aloud:
1. **Vector Brand Intro (~10 s)**: Official institutional/project vector logo choreography transitioning smoothly into the project's core progression (e.g., Stage 1 → 2 → 3).
2. **Cold Open**: State the failure mode and architectural fix in one side-by-side visual before diving into details.
3. **Problem → Mechanism → Multi-Stage Escalation**: On any overview slide that summarizes stages, display each stage's **explicit core finding** (metrics + takeaway), not just its title.
4. **Live System Demo Capture**: Embed real, deterministic recordings of the working software/demo rather than mockups.
5. **Honest Boundaries & Limitations**: Dedicate one clean scene to what the method does *not* solve and why the target deployment scope (e.g., 7B–8B local edge models) is intentional.
6. **"One More Thing" Engineering Keynote + Bookend Finale (~35–40 s)**: Share transferable engineering methodology (such as multi-agent control planes or tooling lessons), then close with a short (<5 s) brand bookend matching the intro.

## 2. Deterministic HTML/Canvas Stage & Chrome CDP Rendering

Replace live screen recording (which suffers from cursor jitter, frame drops, and audio desync) with a deterministic time-indexed web stage:
- Build a fixed `1920x1080` HTML stage exposing `window.setTime(sceneIndex, seconds)`. Annotate every animated element with `data-at` cue timestamps (or `@lineIndex+offset` relative to narration lines) so animations stay locked to spoken beats.
- Drive headless Chrome via DevTools Protocol (`Page.captureScreenshot`) at exact `1/30 s` increments and pipe PNG frames directly to FFmpeg (`-r 30`).
- **Real pitfalls to avoid**:
  - *Font fallback drift on macOS/Linux*: Never specify `'Inter Display'` alone in inline styles — if only `Inter` is installed, browsers fall back to a serif font. Always include a full geometric sans stack (`"Inter Display", Inter, "SF Pro Display", "Helvetica Neue", sans-serif`).
  - *CSS cascade border overrides*: Define semantic border utility classes (`.bcy`, `.bgr`, `.bam`, `.brd`, `.bvi`) **after** base card classes (`.col { border: 2px solid var(--ln); }`) or mark them `!important` so colored borders are never silently flattened to default slate.
  - *Vector logo fidelity*: Extract exact `<path>` geometry from the institution's official vector brand PDF/SVG rather than hand-approximating shapes.

## 3. Natural Open-Weight Narration & Cue-Locked SFX Mastering

When cloning or synthesizing narration locally (e.g., `Qwen3-TTS-12Hz-1.7B` from the author's own consent-provided voice sample):
- **Phrase-aware chunking**: Split narration at natural clause and sentence boundaries with explicit micro-pauses (`0.25–0.55 s`) so intonation falls cleanly at sentence ends (inspired by breath-aware TTS practices).
- **Automated defect screening**: Scan every synthesized chunk's trailing 300–500 ms energy envelope to catch **hot-cut endings**, **mid-sentence vacuum drops**, or **droning vowel tails**. Re-synthesize only flagged chunks instead of re-rendering the entire talk.
- **Broadcast mastering**: Apply light high-pass filtering (~75 Hz), gentle de-essing, subtle room-tone continuity, and loudness normalization (`~ -16 LUFS`, true peak `<= -1.5 dBTP`).
- **Cue-locked harmonic SFX**: Extract exact `data-at` timestamps from the HTML stage programmatically and synthesize a subtle, single-key harmonic bed (e.g., D-major plucks/chimes/soft whooshes kept `-18` to `-24 dB` under voice). Guard envelope exponentials with `np.maximum(0.0, ...)` to prevent `NaN` warnings on zero crossings.

## 4. Expressive Pixel-Art Presenter Compositing

To add human presence without covering dense diagrams:
- Separate body poses (`sheet_actions.png`) from mouth shapes (`sheet_mouths.png`) and composite cleanly at exact pixel-nearest scaling onto a dedicated safe zone (typically bottom-right).
- **Avoid monotonous or "panting" lip-sync**: Drive mouth frames from smoothed narration RMS energy, **cap extreme wide/tongue-out mouth frames** (keep below ~6–8% of frames), and layer subtle idle breathing, speech-linked micro-bob, gentle tilt, and contextual pixel RPG emotes (`!`, `?`, `✓`, spark) tied to scene beats.
- **Collision audit**: Verify every scene's bottom-right corner against URLs, captions, and numbered callout badges so the presenter never overlaps slide content.

## 5. Drift-Free FFmpeg Assembly & Visual QA

- **Critical pitfall — AAC priming drift (`Non-monotonic DTS`)**: Never concatenate AAC-encoded `.mp4` segments directly with `-c copy` across mixed intros/scenes/outros. Instead, decode every segment's audio to exact frame-matched PCM `.wav` (`48 kHz` stereo, padded/trimmed to exact `frames / 30.0` seconds), concatenate video and WAV streams separately, and run **one single final encode** (`libx264 -profile:v high -pix_fmt yuv420p` + `aac -b:a 192k -ar 48000`).
- **Dual subtitle export**: Emit synchronized `.srt` (for media players/LMS uploads) and `.vtt` (for interactive HTML `<video><track>` playback) from the final assembled timeline timestamps.
- **Visual & decode QA**: Run `ffmpeg -v error -i final.mp4 -f null -` (require 0 errors), inspect multi-frame contact sheets across all scenes for clipping/overflow/collisions, and verify every spoken number against committed project artifacts.

## Verification checklist

- [ ] `ffprobe` confirms target resolution (`1920x1080`), constant `30 fps`, `yuv420p`, `48 kHz` stereo audio, and exact expected duration.
- [ ] `ffmpeg -v error -i <final.mp4> -f null -` reports **0 errors** and **0 Non-monotonic DTS** warnings.
- [ ] Automated narration QC confirms **0 vacuum drops / hot-cut tails** across all speech chunks.
- [ ] Contact-sheet visual QA confirms zero text clipping, zero serif font fallback, zero CSS border override regressions, and zero presenter-to-caption collisions.
- [ ] Synchronized `.srt` and `.vtt` cue timestamps match scene transitions and every spoken metric matches committed result files.

## Related skills

`evidence-bound-report-pipeline`, `attack-defense-demo`, `heterogeneous-multi-agent-control`.
