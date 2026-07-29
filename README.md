# Smart Image Resizer

Production-ready MVP for browser-based image resizing and aspect-ratio fitting.

Upload an image, choose a target resolution and fit mode, preview the result, and download PNG / JPG / WebP. Non-AI modes run entirely on the server with [Sharp](https://sharp.pixelplumbing.com/). AI extend is abstracted behind a pluggable provider interface so you can later wire Replicate, Fal.ai, Runware, or a custom ComfyUI backend.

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
    ai/                      # Outpaint provider interface + mock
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

The AI path is intentionally provider-agnostic:

1. Compute contain layout for the target canvas
2. Build a transparent base image with the subject centered (or aligned)
3. Build a mask (white = generate, black = preserve)
4. Call `OutpaintProvider.outpaint(...)`
5. Composite the original subject back on top of the generated result

Key files:

- `src/lib/ai/types.ts` — `OutpaintRequest`, `OutpaintResult`, `OutpaintProvider`
- `src/lib/ai/mock-provider.ts` — placeholder; returns structured “not configured” unless enabled
- `src/lib/ai/index.ts` — factory (`AI_PROVIDER` env switch)
- `src/lib/image/modes/ai-extend.ts` — canvas/mask prep + composite

### Environment variables

See `.env.example`.

| Variable | Purpose |
| --- | --- |
| `AI_PROVIDER` | `mock` (default). Future: `replicate`, `fal`, `runware`, `comfyui` |
| `AI_OUTPAINT_ENABLED` | Must be `true` for the mock/real provider to accept jobs |
| `REPLICATE_API_TOKEN` / `FAL_KEY` / `RUNWARE_API_KEY` / `COMFYUI_BASE_URL` | Future credentials |
| `AI_DEFAULT_PROMPT` / `AI_DEFAULT_NEGATIVE_PROMPT` | Optional defaults |

With the default mock provider and `AI_OUTPAINT_ENABLED=false`, selecting **AI extend** returns HTTP 503 with code `AI_PROVIDER_NOT_CONFIGURED`. All other modes work immediately.

## Next steps: wire a real outpainting backend

1. Implement `OutpaintProvider` for your vendor (copy `mock-provider.ts` as a template).
2. Register it in `getOutpaintProvider()` inside `src/lib/ai/index.ts`.
3. Map `OutpaintRequest.imageBuffer` + `maskBuffer` to the vendor’s inpaint/outpaint API.
4. Ensure the provider returns an image matching `width` × `height`.
5. Set credentials in `.env.local` and `AI_OUTPAINT_ENABLED=true`.
6. Optionally expose prompt / seed / strength controls already reserved on the request type and UI.

### Suggested provider mapping

| Vendor | Typical inputs |
| --- | --- |
| Replicate | base64 image + mask, prompt, negative prompt |
| Fal.ai | image URL/data URI + mask, model id |
| Runware | task payload with image/mask URIs |
| ComfyUI | workflow JSON with image/mask nodes + prompt |

## Architecture decisions

- **In-memory processing** for MVP — no object storage; request buffer → Sharp → response bytes.
- **API route over server action** for binary upload/download control and response headers.
- **Mode modules** (`crop`, `solid-pad`, `blur-fill`, `mirror-fill`, `ai-extend`) keep the processor thin and easy to extend.
- **Pure layout math** lives in `layout-math.ts` so scaling/alignment can be unit-tested without Sharp.
- **Zod validation** at the API boundary enforces size, MIME, and resolution limits.
- **Subject preservation** for AI mode: original fitted region is always re-composited after generation.

## Edge cases handled (and remaining risks)

| Case | Handling |
| --- | --- |
| Unsupported MIME | 415 `UNSUPPORTED_TYPE` |
| File &gt; 20 MB | 413 `FILE_TOO_LARGE` |
| Extreme output resolution | Zod rejects above pixel budget |
| EXIF orientation | `sharp().rotate()` normalizes before geometry |
| AI provider missing | 503 `AI_PROVIDER_NOT_CONFIGURED` |
| Corrupt image | Sharp / metadata errors → 500 with message |
| Aspect already matches | Contain modes still work (no visible padding) |
| Very thin letterbox strips | Mirror mode clamps strip sizes to available edges |
| Transparent PNG + JPG export | Encoded via Sharp; transparency flattened for JPG |
| Animated GIF | First-frame style decode via Sharp (animation not preserved) |
| Huge memory spikes | Hard caps on upload bytes and output pixels; still monitor in production |

## Security notes

- MIME allowlist + byte-size cap on uploads
- Dimension and total-pixel caps on outputs
- No eval / remote URL fetching of user-controlled images in MVP
- Secrets only via environment variables
- No auth in MVP — do not expose publicly without rate limiting and abuse controls

## License

MIT
