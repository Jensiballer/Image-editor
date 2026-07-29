# Smart Image Resizer

Production-ready MVP for browser-based image resizing and aspect-ratio fitting.

Upload an image, choose a target resolution and fit mode, preview the result, and download PNG / JPG / WebP. Non-AI modes run entirely on the server with [Sharp](https://sharp.pixelplumbing.com/). AI extend uses a pluggable provider interface with real **Fal.ai** and **Replicate** backends (plus a local mock).

## Stack

- Next.js 15 (App Router)
- TypeScript
- React 19
- Tailwind CSS 4
- Sharp (server image pipeline)
- Zod (request validation)
- Vitest (pure layout math tests)

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local development server |
| `npm run build` | Production build |
| `npm start` | Run production server |
| `npm run lint` | ESLint |
| `npm test` | Run unit tests |

## Recent enhancements

- Accessible before/after comparison slider (pointer + keyboard range input)
- Visual alignment control grid (center / top / bottom / left / right)
- Solid-fill color picker with presets + hex input
- JPG/WebP quality slider with ARIA valuetext
- Client-side file + dimension validation before generate
- Server MIME, extension, size, and Sharp decode validation
- React error boundary + clearer processing status messages
- Session result history panel (restore / download / clear)
- Controls split into smaller modules under `src/components/controls/`
- Expanded layout-math and client-validation unit tests
- Real AI backends: Fal.ai (`fal-ai/inpaint` + SDXL) and Replicate (`flux-fill-dev`)
- Provider timeouts, retries, and structured AI error codes in the UI

## Features

1. Drag-and-drop / file picker upload with MIME + size validation
2. Source preview with width, height, file size, and aspect ratio
3. Preset resolutions (1080p, QHD, 4K, portrait) plus custom W×H
4. Fit modes:
   - **Crop to fill** — cover + crop (may cut edges)
   - **Solid color padding** — contain + pad color
   - **Blurred background fill** — contain + blurred cover background
   - **Mirrored edge fill** — contain + mirrored edge strips
   - **AI extend / outpaint** — mask empty regions and call provider abstraction
5. Export as PNG, JPG, or WebP (quality slider for lossy formats)
6. Before/after comparison slider
7. Progress states, loading indicators, and structured API errors

## Project structure

```
src/
  app/
    api/process/route.ts     # Upload + process endpoint
    layout.tsx
    page.tsx
    globals.css
  components/                # Uploader, controls, preview, compare, download
  lib/
    ai/                      # Outpaint providers (Fal, Replicate, mock) + HTTP helpers
    config/                  # Presets, fit modes, limits
    image/                   # Sharp processor + per-mode pipelines
    schemas/                 # Zod validation
    types/                   # Shared TypeScript types
    utils/                   # Aspect ratio + layout math helpers
  __tests__/                 # Pure function tests
```

## API

`POST /api/process` (`multipart/form-data`)

| Field | Type | Notes |
| --- | --- | --- |
| `file` | File | Required. JPEG / PNG / WebP / GIF / TIFF, max 20 MB |
| `width` | number | 16–8192 |
| `height` | number | 16–8192 |
| `mode` | string | `crop` \| `solid` \| `blur` \| `mirror` \| `ai-extend` |
| `format` | string | `png` \| `jpg` \| `webp` (default `png`) |
| `quality` | number | 1–100 (default 90) |
| `padColor` | string | Hex color for solid mode (default `#0f172a`) |
| `alignment` | string | `center` \| `top` \| `bottom` \| `left` \| `right` |
| `prompt` | string | Optional, AI mode |
| `negativePrompt` | string | Optional, AI mode |

Success response: raw image bytes with headers `X-Image-Width`, `X-Image-Height`, `X-Image-Format`, `X-Image-Mode`, `X-Processing-Ms`.

Error response JSON:

```json
{ "error": "Human readable message", "code": "AI_PROVIDER_NOT_CONFIGURED" }
```

## AI extend architecture

The AI path stays provider-agnostic:

1. Compute contain layout for the target canvas
2. Build a transparent base image with the subject centered (or aligned)
3. Build a mask (white = generate, black = preserve), with a small feather inset for seam blending
4. Call `OutpaintProvider.outpaint(...)` (Fal / Replicate / mock)
5. Download the generated image server-side
6. Composite the original subject back on top so the center content is preserved

Key files:

| File | Role |
| --- | --- |
| `src/lib/ai/types.ts` | `OutpaintProvider` contract + structured errors |
| `src/lib/ai/config.ts` | Env-driven runtime config |
| `src/lib/ai/fal-provider.ts` | Fal.ai implementation |
| `src/lib/ai/replicate-provider.ts` | Replicate implementation |
| `src/lib/ai/mock-provider.ts` | Local passthrough |
| `src/lib/ai/http.ts` | Timeouts, retries, downloads |
| `src/lib/ai/index.ts` | Provider factory (`AI_PROVIDER`) |
| `src/lib/image/modes/ai-extend.ts` | Canvas/mask prep + final composite |

### Models in use

| Provider | Default model | Notes |
| --- | --- | --- |
| **Hugging Face Space (default, free)** | [`fffiloni/diffusers-image-outpaint`](https://huggingface.co/spaces/fffiloni/diffusers-image-outpaint) | Diffusers outpaint on public ZeroGPU. No paid key required. Optional `HF_TOKEN` improves queue priority. |
| **Fal.ai** | Endpoint `fal-ai/inpaint` + SDXL inpainting checkpoint | Paid/credits. Mask-based inpaint. |
| **Replicate** | `black-forest-labs/flux-fill-dev` | Paid. FLUX.1 Fill. |
| **Mock** | `passthrough-mock` | Local UI testing only. |

### Setup: free Hugging Face (default)

Works out of the box for light use:

```bash
AI_PROVIDER=huggingface
AI_OUTPAINT_ENABLED=true
# Strongly recommended for ZeroGPU (free token):
HF_TOKEN=hf_xxx
```

Create a free token at [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) (read access is enough), put it in `.env.local`, and restart the server.

Then choose **AI extend / outpaint** in the UI and Generate. The first request may take longer while the Space wakes up; transient queue / file-download errors are retried automatically.

**Limits of the free Space**
- Target sides are mapped into **720–1536px** for the model, then resized to your requested output
- Public GPU can be busy / cold-start; expect 15–180s
- Anonymous ZeroGPU has a short daily quota — without `HF_TOKEN` you may see quota / 403 / 404 failures after a few runs
- ZeroGPU file URLs can briefly return **403 File not allowed**; the app retries across result URLs automatically
- Quality is “good enough for demos”, not commercial-grade consistency
- No guarantee of uptime — this is a community Space
- If free Space stays unreliable, keep `HF_TOKEN` set, or switch `AI_PROVIDER` to `fal` / `replicate`


### Shared environment variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `AI_PROVIDER` | `huggingface` \| `fal` \| `replicate` \| `mock` | `huggingface` |
| `AI_OUTPAINT_ENABLED` | Master switch (`huggingface` defaults on) | `true` for HF |
| `HF_TOKEN` | Optional free HF token for better queue priority | — |
| `HF_OUTPAINT_SPACE` | Gradio Space id | `fffiloni/diffusers-image-outpaint` |
| `AI_TIMEOUT_MS` | Per-request timeout | `180000` |
| `AI_MAX_RETRIES` | Retries on transient failures | `3` |
| `FAL_KEY` / `REPLICATE_API_TOKEN` | Paid provider credentials | — |

Provider failures return **502** `AI_PROVIDER_ERROR`. Timeouts return **504** `AI_PROVIDER_TIMEOUT`. Missing/disabled config returns **503**. The UI surfaces these as status alerts and does not crash.

### Setup: Fal.ai / Replicate (optional paid)

```bash
AI_PROVIDER=fal
AI_OUTPAINT_ENABLED=true
FAL_KEY=your_fal_key
```

```bash
AI_PROVIDER=replicate
AI_OUTPAINT_ENABLED=true
REPLICATE_API_TOKEN=r8_...
```

### Assumptions and limitations

- **Invented pixels** — AI extend hallucinates content outside the original frame; results vary by prompt and model.
- **Subject preservation** — the fitted original is always re-composited after generation; the model cannot permanently overwrite that region.
- **Free HF Space limits** — sides clamped to 720–1536 for the model, then resized; public GPU may be cold or busy.
- **Resolution** — paid providers may also rescale internally; we resize back to the requested target before compositing.
- **Latency** — outpaint can take 15–180s. `maxDuration = 180` is set on the API route for compatible hosts.
- **Negative prompts** — used by Fal SDXL; ignored by the free HF Space / FLUX Fill.
- **No auth / rate limits in MVP** — do not expose AI mode publicly without abuse controls.
- **Network required** — needs egress to `*.hf.space` (and optionally `fal.run` / `api.replicate.com`).

### Swapping to another backend later

1. Implement `OutpaintProvider` (copy `huggingface-provider.ts` / `fal-provider.ts`).
2. Register it in `getOutpaintProvider()` (`src/lib/ai/index.ts`).
3. Add credentials to `.env.example`.
4. Keep returning a full-frame image buffer; `ai-extend.ts` handles subject re-composite.

## Architecture decisions

- **In-memory processing** for MVP — no object storage; request buffer → Sharp → response bytes.
- **API route over server action** for binary upload/download control and response headers.
- **Mode modules** (`crop`, `solid-pad`, `blur-fill`, `mirror-fill`, `ai-extend`) keep the processor thin and easy to extend.
- **Pure layout math** lives in `layout-math.ts` so scaling/alignment can be unit-tested without Sharp.
- **Zod validation** at the API boundary enforces size, MIME, and resolution limits.
- **Subject preservation** for AI mode: original fitted region is always re-composited after generation.
- **Isolated AI providers** — Hugging Face / Fal / Replicate never leak into UI components; only the factory + `ai-extend` pipeline know about them.

## Edge cases handled (and remaining risks)

| Case | Handling |
| --- | --- |
| Unsupported MIME | 415 `UNSUPPORTED_TYPE` |
| File &gt; 20 MB | 413 `FILE_TOO_LARGE` |
| Extreme output resolution | Zod rejects above pixel budget |
| EXIF orientation | `sharp().rotate()` normalizes before geometry |
| AI provider missing | 503 `AI_PROVIDER_NOT_CONFIGURED` |
| AI provider failure | 502 `AI_PROVIDER_ERROR` (UI alert, app stays up) |
| AI timeout | 504 `AI_PROVIDER_TIMEOUT` with retries beforehand |
| Corrupt image | Sharp / metadata errors → structured error |
| Aspect already matches | Contain modes still work (no visible padding) |
| Very thin letterbox strips | Mirror mode clamps strip sizes to available edges |
| Transparent PNG + JPG export | Encoded via Sharp; transparency flattened for JPG |
| Animated GIF | First-frame style decode via Sharp (animation not preserved) |
| Huge memory spikes | Hard caps on upload bytes and output pixels; still monitor in production |

## Security notes

- MIME allowlist + byte-size cap on uploads
- Dimension and total-pixel caps on outputs
- No eval / remote URL fetching of user-controlled images in MVP
- Secrets only via environment variables (`FAL_KEY`, `REPLICATE_API_TOKEN`)
- No auth in MVP — do not expose publicly without rate limiting and abuse controls

## License

MIT
