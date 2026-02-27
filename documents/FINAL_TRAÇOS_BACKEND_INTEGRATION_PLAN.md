# Final Integration Plan - Tracos Interiores Backend Logic

**Project:** SocialMediaTracker x Tracos Interiores AI Generation  
**Date:** 2026-02-26  
**Status:** Execution Plan (Consolidated)

---

## 1) Why this plan exists

The current backend integration is functionally connected, but it does not yet preserve the original Tracos Interiores generation behavior. In particular:

1. `generateAIContent` currently uses a generic prompt template.
2. The rich persona and strategic goal logic from the standalone app are not centralized server-side.
3. OCR payload handling (`OCR_PDF::`) must be explicitly supported in backend generation paths.

This document merges:

- the broader SocialMediaTracker-first migration roadmap (security, auth, storage, no client Gemini usage), and
- the backend prompt-retrofit proposal (persona parity + prompt builders + OCR path).

---

## 2) Final objective

Deliver a secure, backend-only AI generation architecture in SocialMediaTracker that preserves Tracos Interiores output quality and behavior parity with the standalone generator.

Definition of success:

1. No direct Gemini calls remain in frontend generation paths.
2. Backend prompting uses Tracos persona, platform rules, strategic goals, CTA logic, and anti-repetition logic.
3. OCR PDF payloads are parsed and processed correctly server-side.
4. Auth + workspace authorization are enforced for all AI operations.
5. Image outputs are persisted as Storage URLs (not base64 blobs in post documents).

---

## 3) Scope (in and out)

### In scope

- Backend prompt module creation.
- `generateAIContent` retrofit to use Tracos prompt builders.
- OCR payload support in backend.
- Structured contracts, validation, and auth checks.
- Frontend migration to callable functions.
- Save as Draft / Save All integration with Tracker post model.

### Out of scope (this cycle)

- Full per-workspace dynamic AI persona configuration.
- New dashboard analytics for AI quality/performance.
- Large UI redesign unrelated to migration.

---

## 4) Consolidated implementation plan

## Phase 0 - Baseline and contract freeze

**Goal:** eliminate ambiguity before code migration.

**Tasks**

1. Freeze request/response contracts for:
   - `generateAIContent`
   - `generateAIImage`
2. Confirm enum alignment (`linkedin`, `instagram`, `facebook`, `x`) with Tracker model.
3. Finalize error taxonomy: `permission-denied`, `invalid-argument`, `internal`.
4. Produce a migration checklist of all generation entry points (single, planner, regenerate, drawer).

**Acceptance criteria**

- Contract doc approved and referenced in PR descriptions.
- All generation call sites are enumerated with no unknown paths.

---

## Phase 1 - Prompt parity module (Tracos persona)

**Goal:** move rich prompting logic into backend and keep behavior parity with old app.

**Primary deliverable**

- `[NEW] functions/src/prompts/tracosInteriores.js`

**Module API**

1. `getSystemInstruction(platform, goal, ctaLink)`
2. `buildUserContent(userInput, inputType, platform, previousPostText)`

**Implementation details**

1. Port prompt blocks from old `brandConfig.ts` + `geminiService.ts`.
2. Preserve:
   - Portuguese (PT-PT) orientation
   - platform-specific rules (LinkedIn/Instagram/Facebook/X)
   - strategic goal directives
   - lead-generation CTA override behavior
   - anti-repetition instruction using `previousPostText`
3. Keep prompt text centralized in one backend module to avoid drift.

**Acceptance criteria**

- Prompt outputs for representative scenarios match old behavior intent.
- No generic placeholder template remains for production content generation.

---

## Phase 2 - `generateAIContent` retrofit

**Goal:** make Cloud Function use backend prompt builders and robust parsing.

**Primary deliverable**

- `[MODIFY] functions/src/generateAIContent.js`

**Tasks**

1. Import `getSystemInstruction` and `buildUserContent` from `./prompts/tracosInteriores`.
2. Replace generic prompt path with:
   - `buildUserContent(...)` for user prompt assembly
   - `getSystemInstruction(...)` for `systemInstruction`
3. Keep web search tool support:
   - enable native `googleSearch` tool when `enableWebSearch` is true
   - adapt user prompt so model can leverage search context appropriately
4. Enforce schema output shape:
   - `{ postContent, suggestedImagePrompt }`
   - robust JSON parse + deterministic fallback errors

**Acceptance criteria**

- Text/voice generation uses Tracos builders for all supported platforms/goals.
- Function returns valid structured payload or deterministic typed error.

---

## Phase 3 - OCR/PDF backend path

**Goal:** preserve scanned PDF behavior after frontend migration.

**Tasks**

1. Detect `OCR_PDF::` prefix in `inputType = FILE` payloads.
2. Parse JSON payload into Gemini `inlineData` parts safely.
3. Build OCR instruction flow equivalent to old service behavior.
4. Add defensive handling for malformed payloads (`invalid-argument`).

**Acceptance criteria**

- OCR payloads produce generation results without client-side Gemini dependency.
- Invalid OCR payloads fail with deterministic validation errors.

---

## Phase 4 - Auth and authorization hardening

**Goal:** secure generation endpoints according to Tracker standards.

**Tasks**

1. Require authenticated Firebase user on callable context.
2. Verify workspace membership for provided `workspaceId`.
3. Enforce role policy (`admin`/`editor` allow; others deny).
4. Return explicit denial messages and error codes.

**Acceptance criteria**

- Non-member, wrong-workspace, and low-role requests are denied.
- Authorized users can generate successfully.

---

## Phase 5 - Frontend migration to callable backend

**Goal:** remove all direct frontend Gemini usage.

**Tasks**

1. Implement/normalize thin client service (for example `web/src/services/gemini.ts`) calling callable functions.
2. Migrate all generation triggers:
   - single post
   - weekly planner
   - regenerate modal
   - post drawer regenerate (if in current scope)
3. Preserve existing loading/error/output UX behavior.

**Acceptance criteria**

- Code search confirms no direct `@google/genai` usage in web generation paths.
- Existing UX remains stable for core generation flows.

---

## Phase 6 - Image persistence and draft pipeline

**Goal:** complete secure integration into Tracker data lifecycle.

**Tasks**

1. Route image generation through backend function.
2. Convert base64 image output to Firebase Storage object.
3. Save Storage URL (plus optional storage path metadata) in post model.
4. Implement `Save as Draft` and `Save All` planner flow mapping.

**Acceptance criteria**

- Firestore stores URLs, not base64 blobs.
- Saved drafts render correctly after reload and appear in Posts/Calendar flows.

---

## Phase 7 - Observability and cloud verification

**Goal:** make production support and validation reliable.

**Tasks**

1. Add structured logs with `workspaceId`, `userId`, `requestId`, request type, latency, result.
2. Categorize errors by auth/validation/provider/storage.
3. Execute emulator and cloud test matrix.
4. Publish E2E verification report under `documents/`.

**Acceptance criteria**

- Failures are diagnosable from logs without local reproduction.
- Critical cloud generation scenarios pass.

---

## 5) Recommended PR slicing

1. **PR-A:** Phase 0 + Phase 1 (contract freeze + prompt parity module).
2. **PR-B:** Phase 2 + Phase 3 (content function retrofit + OCR path).
3. **PR-C:** Phase 4 + Phase 5 (auth hardening + frontend callable migration).
4. **PR-D:** Phase 6 (image storage URLs + draft save flows).
5. **PR-E:** Phase 7 (observability + cloud E2E report).

Guideline: keep each PR focused and reviewable (target 150-400 lines when feasible, excluding lockfiles/generated files).

---

## 6) Test and verification matrix

## Local emulator checks

1. Start Firebase emulator in functions workspace.
2. Run generation from web route (for example `/generate`) against local callable functions.
3. Validate:
   - text input generation
   - voice input generation
   - URL/file source grounding
   - OCR_PDF payload flow
   - lead-generation CTA override
   - anti-repetition with `previousPostText`

## Security checks

1. Unauthorized user denied.
2. Wrong workspace denied.
3. Viewer role denied (if policy requires editor+).

## Persistence checks

1. Save as Draft writes canonical post document.
2. Planner Save All writes expected batch.
3. Image references are Storage URLs and load after refresh.

---

## 7) Risks and mitigations

1. **Prompt drift during port**  
   Mitigation: snapshot old prompt outputs for representative scenarios and compare intent.
2. **Hidden direct Gemini call paths**  
   Mitigation: code search gate in PR checklist (`No direct client Gemini usage`).
3. **OCR payload parsing failures**  
   Mitigation: strict payload validation + malformed fixture tests.
4. **Role model mismatches by environment**  
   Mitigation: explicit auth fixtures for DEV/STAGING/PROD-like emulator tests.
5. **Storage permission issues**  
   Mitigation: validate Storage rules with real workspace user flows before rollout.

---

## 8) Immediate next action

Start **PR-A**:

1. Freeze callable contracts and error codes.
2. Implement `functions/src/prompts/tracosInteriores.js` with full persona logic.
3. Add baseline unit tests for prompt builder output shape and core branching.

This sequence unblocks secure function retrofit while preserving Tracos Interiores content quality from day one.
