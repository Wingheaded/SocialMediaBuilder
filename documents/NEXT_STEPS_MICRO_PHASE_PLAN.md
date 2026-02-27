# Next Steps Micro-Phase Plan

**Project:** Tracos Interiores AI Generator x SocialMediaTracker Integration  
**Date:** 2026-02-21  
**Scope:** Post-Phase 2 execution plan (workflow deepening + backend security + cloud verification)

---

## 1) Purpose

This plan breaks the remaining integration into small, low-risk phases so implementation can move forward without large, hard-to-review code drops.

Execution goals:

1. Keep each PR focused and testable.
2. Reduce regressions by separating security work from UX polish.
3. Reach cloud-validated end-to-end generation with proper auth and storage.

---

## 2) Working Rules (to avoid getting lost)

1. One micro-phase per PR whenever possible.
2. Max target size: 150-400 changed lines per PR (excluding lockfiles/generated files).
3. Every phase must include explicit acceptance checks before moving to the next.
4. Do not mix backend security refactors with unrelated UI redesign in the same PR.
5. Keep old behavior behind temporary adapters only when needed; remove adapters within two phases.

---

## 3) Micro-Phases

## Phase 3.0 - Baseline Freeze and Audit (Preparation)

**Objective:** Lock in current behavior and create a safe baseline before deeper changes.

**Tasks**

- Capture current generation flow map: `GeneratorView` -> service calls -> save draft hooks.
- List all client-side Gemini touchpoints in `.ts/.tsx` files.
- Document all entry points that can generate content/images (single post, planner, regenerate paths).

**Deliverables**

- Short audit note committed in `documents/`.
- Checklist of files/functions to migrate.

**Acceptance Criteria**

- Team has a complete list of generation code paths with no unknowns.

---

## Phase 3.1 - Content Generation Backend Contract

**Objective:** Define and implement the server contract for text generation only.

**Tasks**

- Finalize request/response schema for `generateAIContent` callable.
- Include required fields: `workspaceId`, `platform`, prompt inputs, metadata.
- Include structured error codes (`permission-denied`, `invalid-argument`, `internal`).
- Add runtime validation for incoming payload.

**Deliverables**

- Updated `functions/src/generateAIContent.ts` with stable contract.
- Shared TypeScript types for client-function payload alignment.

**Acceptance Criteria**

- Function runs in emulator with valid payload.
- Invalid payloads fail with deterministic error codes.

---

## Phase 3.2 - Content Auth and Workspace Authorization

**Objective:** Enforce secure access on content generation.

**Tasks**

- Require authenticated Firebase user in callable context.
- Verify membership inside target `workspaceId`.
- Enforce role policy (member/editor/owner as defined by product rules).
- Add clear denial messages for unauthorized requests.

**Deliverables**

- Authorization guard utilities used by `generateAIContent`.
- Unit tests for allow/deny cases.

**Acceptance Criteria**

- Non-member and wrong-workspace calls are denied.
- Authorized user can still generate normally.

---

## Phase 3.3 - Client Migration for Content Calls

**Objective:** Remove direct client-side Gemini usage for text generation.

**Tasks**

- Replace direct Gemini calls in frontend services with callable function client.
- Keep UI behavior unchanged (loading, errors, output mapping).
- Add compatibility adapter only if required to avoid large component rewrites.

**Deliverables**

- Updated frontend generation service(s) calling Cloud Functions.

**Acceptance Criteria**

- No text generation path uses Gemini directly in client code.
- Existing single-post and planner generation still works locally.

---

## Phase 3.4 - Image Generation Backend Contract

**Objective:** Mirror secure architecture for image generation.

**Tasks**

- Implement/normalize `generateAIImage` callable request/response schema.
- Add payload validation and structured errors.
- Ensure function returns base64 (temporary) plus metadata during transition.

**Deliverables**

- Updated `functions/src/generateAIImage.ts` with validated contract.

**Acceptance Criteria**

- Emulator returns generated image data for valid requests.
- Bad input returns deterministic validation errors.

---

## Phase 3.5 - Storage URL Pipeline for Images

**Objective:** Stop persisting inline base64 and move to Firebase Storage URLs.

**Tasks**

- Decode/convert base64 in backend flow.
- Upload image bytes to workspace-scoped Storage path.
- Return Storage URL (and optional storage path reference) to client.
- Update draft persistence mapping to save URL only.

**Deliverables**

- Storage upload utility + naming convention (`workspaceId/postId/timestamp`).
- Updated persistence payloads to use image URLs.

**Acceptance Criteria**

- Saved drafts render images after page reload.
- Firestore stores URLs, not large base64 blobs.

---

## Phase 3.6 - Client Migration for Image Calls

**Objective:** Remove direct client-side Gemini usage for image generation.

**Tasks**

- Switch all image generation triggers to callable backend path.
- Preserve current UI states and error handling.
- Confirm image preview works with returned Storage URLs.

**Deliverables**

- Updated frontend image service and call sites.

**Acceptance Criteria**

- No image generation path uses direct Gemini client APIs.
- Image generation + save draft works end-to-end in local emulation.

---

## Phase 3.7 - PostDrawer Retrofit (Regenerate with AI)

**Objective:** Extend AI workflows beyond `/generate` into standard post editing.

**Tasks**

- Add `Regenerate with AI` actions to existing `PostDrawer` component.
- Reuse same generation backend contract to avoid duplicate logic.
- Ensure regenerated content maps correctly back to post form/state.

**Deliverables**

- PostDrawer UI action + integration handlers.

**Acceptance Criteria**

- User can regenerate from PostDrawer without navigating to Generator page.
- Result can be saved as draft through existing post flow.

---

## Phase 3.8 - Weekly Planner Cadence Engine Alignment

**Objective:** Replace simple consecutive date logic with workspace cadence rules.

**Tasks**

- Implement cadence resolver using workspace defaults.
- Apply timezone-aware date assignment.
- Handle edge cases: weekends disabled, start date gaps, DST transitions.

**Deliverables**

- Dedicated planner date assignment utility with tests.

**Acceptance Criteria**

- Planner-generated dates match workspace cadence configuration.
- At least 3 edge-case scenarios covered by tests.

---

## Phase 3.9 - Observability and Safety Nets

**Objective:** Make production debugging and monitoring straightforward.

**Tasks**

- Add structured logs in functions: `workspaceId`, `userId`, request type, latency, result.
- Add error categorization for auth, validation, provider, and storage failures.
- Add lightweight request ID propagation from client to backend.

**Deliverables**

- Consistent logging format across both generation functions.

**Acceptance Criteria**

- Failures are diagnosable from function logs without reproducing locally.

---

## Phase 3.10 - Cloud Deploy + End-to-End Verification

**Objective:** Validate real cloud behavior after local completion.

**Tasks**

- Deploy updated functions to target environment.
- Execute scripted manual test matrix:
  - Single post generation -> save draft.
  - Weekly planner generation -> save all drafts.
  - PostDrawer regenerate -> save.
  - Image generation -> Storage URL persisted.
  - Unauthorized user -> denied.
- Verify generated drafts appear in posts/calendar flows.

**Deliverables**

- E2E verification report in `documents/` with pass/fail notes and issues.

**Acceptance Criteria**

- All critical generation flows pass in cloud.
- No client-side Gemini calls remain.

---

## 4) Recommended PR Slicing

1. PR-A: Phases 3.0 + 3.1 (contracts + validation baseline).
2. PR-B: Phase 3.2 + 3.3 (auth + content client migration).
3. PR-C: Phase 3.4 + 3.5 + 3.6 (image backend + storage URLs + client migration).
4. PR-D: Phase 3.7 + 3.8 (workflow polish: PostDrawer + cadence).
5. PR-E: Phase 3.9 + 3.10 (observability + cloud E2E verification).

---

## 5) Definition of Done (Overall)

Integration is complete when all conditions below are true:

1. All AI generation requests (text/image) go through Cloud Functions only.
2. Auth and workspace-role checks are enforced server-side.
3. Images are persisted as Firebase Storage URLs, not base64 payloads.
4. Regenerate is available both in Generator and PostDrawer workflows.
5. Weekly planner follows workspace cadence rules reliably.
6. Cloud E2E verification passes and is documented.

---

## 6) Risk Register (Short)

- **Risk:** Auth model mismatch across environments.  
  **Mitigation:** Add explicit role test fixtures and run emulator auth tests before deploy.

- **Risk:** Storage URL permission issues.  
  **Mitigation:** Validate Storage rules and test image access with real workspace users.

- **Risk:** Hidden client Gemini call paths missed during migration.  
  **Mitigation:** Code search gate before release and PR checklist item: "No direct Gemini client usage".

- **Risk:** Date logic regressions for planner.  
  **Mitigation:** Add timezone and cadence edge-case tests before merge.

---

## 7) Immediate Next Action

Start with **Phase 3.0** and produce a compact migration audit so the team can execute PR-A confidently with no unknown generation paths.
