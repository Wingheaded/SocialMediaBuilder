# Codebase Walkthrough

## 1. What this app does

This project is a frontend AI content assistant for social media.

It generates posts for:

- LinkedIn
- Instagram
- Facebook
- X (Twitter)

It supports multiple input modes (text, voice, URL, file), optional image generation/upload, and a weekly planner flow that generates five posts in one run.

The current branding and prompts are tailored to a human-centered architecture/interiors voice, but the app is structured to be white-labeled.


## 2. Runtime stack and tooling

- React 19 + ReactDOM 19 (`package.json`)
- TypeScript (`tsconfig.json`)
- Vite (`vite.config.ts`)
- Gemini SDK: `@google/genai` (`services/geminiService.ts`)
- PDF parsing: `pdfjs-dist` (`components/InputArea.tsx`, `components/RegenerateModal.tsx`)
- Styling: Tailwind via CDN in `index.html`

Scripts:

- `npm run dev`
- `npm run build`
- `npm run preview`


## 3. Entry points and app bootstrap

### `index.html`

- Loads Tailwind CDN
- Defines import map entries
- Includes base CSS for body, fonts, and scrollbars
- Mounts `index.tsx`

### `index.tsx`

- Creates React root
- Renders `<App />` in strict mode

### `App.tsx`

On mount:

- Sets `document.title` from `brandConfig.pageTitle`
- Injects CSS variables (theme and fonts)
- Injects Google Fonts link from `brandConfig.fonts`


## 4. High-level architecture

### Orchestrator: `App.tsx`

Owns global UI state and feature orchestration, including:

- current view mode (`single` vs `planner`)
- generation loading/error state
- selected platform and strategic goal
- generated content state
- weekly plan state (posts, sources, per-day loading)
- modal state (view post, regenerate)

### Service layer: `services/geminiService.ts`

- Central API: `generateContent(params)`
- Builds prompts based on input type and goal
- Optionally performs web research first
- Requests JSON structured output from Gemini
- Optionally generates an AI image

### Config layer: `config/brandConfig.ts`

- `brandConfig` for UI/brand identity
- `getSystemInstruction(platform, goal, ctaLink?)` for AI behavior

### Data layer: `data/inspirationSources.ts`

- Curated source list by category
- Used for quick inspiration and weekly planner

### Shared contracts: `types.ts`

- `PostContent`, `Platform`, `StrategicGoal`, `InputType`, `InspirationSource`


## 5. Main user flows

## 5.1 Single Post flow

1. User picks platform in `PlatformSelector`.
2. User picks strategic objective in `StrategicGoalSelector`.
3. User enters content via `InputArea` (text, voice, URL, or file).
4. Optional toggles:
   - web search (text/voice)
   - AI cover image
   - uploaded image override
5. `App.handleGeneratePost(...)` calls `generateContent(...)`.
6. Result appears in `PostPreview`.
7. User can copy text and download image.

## 5.2 Quick Inspiration flow

- `InspirationSources` displays random curated source cards.
- Clicking a card generates a post using that source URL.
- `Inspiração Rapida` action chooses a random source automatically.

## 5.3 Weekly Planner flow

1. User switches to planner mode.
2. `handleGenerateWeek` selects 5 diverse sources by category.
3. App triggers one generation per source.
4. `WeeklyPlanner` shows day cards (`DailyPostCard`) with loading and results.
5. Per day, user can:
   - view details (`ViewPostModal`)
   - clear
   - regenerate (`RegenerateModal`) using same source or new input


## 6. AI generation pipeline details (`geminiService.ts`)

### 6.1 Input interpretation

- URL/file input: strict source-fidelity prompt
- text/voice input: knowledge expansion prompt
- anti-repetition instruction is injected if previous post exists

### 6.2 Optional web search

When input is text or voice and web search is enabled:

- model first runs a Google Search tool call
- app asks for a 3-4 paragraph summary
- final post is generated from this summary

### 6.3 Output contract

- Uses `responseMimeType: application/json`
- Uses schema:
  - `postContent` (string or Instagram object `{ caption, hashtags }`)
  - `suggestedImagePrompt` (string)

### 6.4 Image behavior

Priority order:

1. If user uploaded an image: use uploaded image
2. Else if image generation enabled and prompt exists: generate with `gemini-2.5-flash-image`
3. Else: no image

### 6.5 OCR fallback path

If payload begins with `OCR_PDF::`:

- service treats payload as rendered PDF page images
- model extracts text and writes a LinkedIn post
- uses LinkedIn + thought leadership system instruction for this path


## 7. Input handling and preprocessing

### `components/InputArea.tsx`

- Tabs for `InputType` values: `Texto`, `Voz`, `URL`, `Ficheiro`
- Voice capture via Web Speech API (`pt-PT`)
- File handling:
  - `.txt`: read and generate directly
  - `.pdf`: extract text from pages
  - if extracted text is too short, run OCR fallback (first 5 pages)

Behavioral rules:

- CTA link field appears only for `leadGeneration`
- leaving `leadGeneration` clears CTA state
- uploaded image disables AI-image checkbox

### `components/RegenerateModal.tsx`

Regeneration options per day:

- same source (random new version)
- new topic (text)
- new URL
- voice note
- file upload (`.txt`, `.pdf`, with OCR fallback)


## 8. Prompt system and business rules

All strategic behavior is concentrated in `config/brandConfig.ts`.

### `getSystemInstruction(...)` composition

1. Base role + output constraints
2. Strategic objective block (`onlinePresence`, `thoughtLeadership`, `brandAwareness`, `leadGeneration`, `communityEngagement`)
3. Platform-specific rules (`linkedin`, `instagram`, `facebook`, `x`)
4. Universal instructions (including `suggestedImagePrompt` guidance)

### Key rules implemented

- Output language target: Portuguese (Portugal)
- Platform-specific structure and formatting standards
- Lead generation can enforce explicit CTA insertion when `ctaLink` exists
- Partner brand mentions are optional and contextual


## 9. Display and post-processing

### `components/PostPreview.tsx`

- Handles platform look-and-feel in a unified preview card
- Copy button writes generated text to clipboard
- Instagram rendering separates caption and hashtags

### `utils/textFormatters.ts`

- `appendBrandLinks(text)` scans generated text for brand names in `brandConfig.partnerBrands`
- If found, appends a "Fontes Mencionadas" list with URLs
- Applied to LinkedIn content in preview/copy flows


## 10. Weekly planner components

- `components/WeeklyPlanner.tsx`: planner shell and week actions
- `components/DailyPostCard.tsx`: per-day card state (empty/loading/content)
- `components/ViewPostModal.tsx`: detailed post viewer + image download
- `components/RegenerateModal.tsx`: per-day regeneration options


## 11. Data model summary (`types.ts`)

- `Platform`: `'linkedin' | 'instagram' | 'facebook' | 'x'`
- `StrategicGoal`:
  - `thoughtLeadership`
  - `brandAwareness`
  - `leadGeneration`
  - `communityEngagement`
  - `onlinePresence`
- `InputType` enum labels: `Texto`, `Voz`, `URL`, `Ficheiro`
- `PostContent`:
  - `platform`
  - `platforms` partial map keyed by platform
  - `imageUrl`
  - optional `imageType`
  - optional `source`


## 12. Config and environment

### `vite.config.ts`

- Loads env vars with `loadEnv`
- Injects `process.env.API_KEY` and `process.env.GEMINI_API_KEY` from `GEMINI_API_KEY`
- Dev server defaults to host `0.0.0.0` port `3000`

### `metadata.json`

- Defines app name/description and microphone permission request

### `HOW_TO_ADAPT.md`

- White-label guide for changing:
  - brand identity
  - prompt persona/rules
  - inspiration sources
  - metadata


## 13. Risks, constraints, and gaps

1. API key exposure risk:
   - key is injected into frontend runtime bundle
   - no backend proxy in this repo

2. Safety policy risk:
   - all harm categories set to `BLOCK_NONE`

3. Quality guardrails gap:
   - no lint or tests configured in scripts

4. OCR coverage limit:
   - scanned PDF OCR path uses first 5 pages only

5. State persistence:
   - no backend/database/local persistence
   - generated content is lost on refresh

6. Dead/placeholder files:
   - `components/MultiPlatformPreview.tsx`
   - `components/HyperlinkedText.tsx`


## 14. Recommended next improvements

1. Move Gemini API calls behind a secure backend endpoint.
2. Add schema validation and stronger error handling for model JSON responses.
3. Add linting and tests (unit + component smoke tests).
4. Add persistence for generated posts and weekly plans.
5. Consolidate duplicated voice/PDF logic shared by `InputArea` and `RegenerateModal`.
6. Remove or implement placeholder components.


## 15. Important file map

- App orchestration: `App.tsx`
- AI service: `services/geminiService.ts`
- Prompt/branding: `config/brandConfig.ts`
- Input UX: `components/InputArea.tsx`
- Output preview: `components/PostPreview.tsx`
- Planner: `components/WeeklyPlanner.tsx`
- Planner card: `components/DailyPostCard.tsx`
- Planner regenerate modal: `components/RegenerateModal.tsx`
- Planner detail modal: `components/ViewPostModal.tsx`
- Source dataset: `data/inspirationSources.ts`
- Shared types: `types.ts`
- Formatting utility: `utils/textFormatters.ts`
- Build/env setup: `vite.config.ts`
- Adaptation guide: `HOW_TO_ADAPT.md`
