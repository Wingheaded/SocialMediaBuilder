# Full Integration Plan

**Project:** AI Content Generator + SocialMediaTracker Dashboard  
**Date:** 2026-02-18  
**Status:** Final Draft (Ready to convert into PRD)

---

## 1) Executive Summary

This plan consolidates the full integration strategy to merge the current AI Content Generator into the SocialMediaTracker product.

Operating model:

- **Generator app (this repo):** content generation engine (prompting, voice, source grounding, image generation)
- **Dashboard app:** system of record for post management (draft, review, schedule, publish, analytics)

Primary outcome:

- a single product experience where users generate content inside the dashboard and immediately manage lifecycle in existing dashboard flows.

---

## 2) Objectives

1. Integrate generation workflows directly into dashboard UX.
2. Eliminate client-side Gemini API exposure by moving calls to backend Cloud Functions.
3. Reuse dashboard Auth, workspace tenancy, and role model.
4. Save generated output directly into dashboard post pipeline as drafts.
5. Introduce scalable onboarding (brand voice + URL/document source base) for workspace-aware generation.

---

## 3) Non-Goals (for initial integration)

1. Rebuilding dashboard post lifecycle logic.
2. Replacing dashboard calendar/scheduling modules.
3. Building a separate generator-specific post database as source of truth.
4. Full advanced personalization for every tenant in MVP (phased in later).

---

## 4) Current State Consolidation

## 4.1 Generator app (this repo)

- React + TypeScript + Vite.
- Gemini called directly in browser (`services/geminiService.ts`) -> security risk.
- No auth and no persistent DB.
- Static brand and source files (`config/brandConfig.ts`, `data/inspirationSources.ts`).
- Flows: single post, quick inspiration, weekly planner.

## 4.2 Dashboard app (target host)

- React + TypeScript + Vite + Firebase.
- Firebase Auth, role-based access, multi-tenant Firestore.
- Existing post lifecycle and management views.
- Cloud Functions available for backend logic.
- Multiple environments (DEV/STAGING/PROD).

---

## 5) Final Integration Model

## 5.1 Product Boundary

- **Generation domain responsibilities:** prompt composition, retrieval context assembly, generation, optional image generation, generation metadata.
- **Dashboard responsibilities:** canonical post records, review/scheduling/publishing states, calendar and analytics views.

## 5.2 Embedding Strategy

- Integrate generator as dashboard module under route `/generate`.
- Use dashboard shell, navigation, workspace context, and permissions.
- No duplicate login/session management.

## 5.3 Backend Strategy (Critical)

- Replace frontend Gemini SDK calls with Cloud Function proxy.
- Verify Firebase Auth token + workspace membership on every generation request.
- Keep API key server-side only.

---

## 6) Target Architecture

```text
[Dashboard Web]
   |  (Authenticated user, active workspace)
   v
[Generator Module /generate]
   |-- POST generateAIContent --> [Cloud Function] --> [Gemini]
   |-- POST generateAIImage   --> [Cloud Function] --> [Gemini Image]
   |
   |-- POST saveDraft -------------------------> [Dashboard Post Service / Firestore]
   |
   '-- POST source ingestion (future) --------> [Ingestion pipeline + embeddings]
```

Key rule: post lifecycle stays in dashboard data model.

---

## 7) Data Ownership and Contracts

## 7.1 Ownership

Dashboard owns:

- users, workspace membership, roles
- canonical post documents
- status transitions and scheduling metadata

Generation domain owns:

- generation configs and templates
- source ingestion metadata/chunks/embeddings
- generation logs and diagnostics

Shared boundary key:

- `workspaceId` on every operation.

## 7.2 Canonical save-draft contract (Generator -> Dashboard)

```json
{
  "workspaceId": "ws_123",
  "platform": "linkedin",
  "strategicGoal": "thoughtLeadership",
  "copy": "Generated post text...",
  "media": [
    {
      "type": "image",
      "url": "https://..."
    }
  ],
  "aiMeta": {
    "model": "gemini-2.5-flash",
    "promptVersion": "v1",
    "sourceRefs": ["https://..."],
    "inputType": "URL"
  }
}
```

Expected response:

```json
{
  "postId": "post_789",
  "status": "draft"
}
```

## 7.3 Platform alignment

- Keep shared support for `linkedin`, `instagram`, `facebook`.
- Add explicit dashboard handling for `x` where required.
- Keep dashboard-only platforms (`tiktok`, `youtube`) untouched unless generator support is added.

---

## 8) Security and Compliance Plan

1. Remove all direct Gemini client calls.
2. Use server-side secrets only.
3. Enforce role checks (`admin`/`editor`) for generator access.
4. Enforce workspace isolation in API layer and Firestore rules.
5. Add request-level audit logs (`workspaceId`, `userId`, `requestId`, model, latency).

---

## 9) Onboarding and Scalability Plan

## 9.1 Workspace onboarding (new)

Each workspace sets:

- brand voice profile
- content pillars/topics
- URL list
- document uploads (minimum threshold)

## 9.2 Readiness gating

Statuses:

- `incomplete` -> not enough onboarding data
- `processing` -> ingestion in progress
- `ready` -> generation fully workspace-grounded

Recommended MVP gate:

- require minimum source count before production generation.

## 9.3 Knowledge pipeline (phase-based)

1. ingest URL/doc
2. parse/clean/chunk
3. embed + index
4. retrieval at generation time

---

## 10) UX Integration Plan

1. Add sidebar item: `AI Generator`.
2. Add route: `/generate`.
3. Port generator components to dashboard design system.
4. Add actions:
   - `Generate`
   - `Save as Draft`
   - `Save All (Planner)`
   - `Regenerate`
5. Ensure saved content appears immediately in Posts and Calendar views.

---

## 11) Phased Delivery Plan

## Phase 0 - Contract and Mapping (High)

- Freeze API and field mapping.
- Confirm enum and post schema alignment.
- Decide where AI metadata is stored (`posts.aiMeta` vs side collection).

Deliverable: signed integration contract.

## Phase 1 - Secure Core Integration (High)

- Implement Cloud Functions for text/image generation.
- Replace frontend Gemini service with backend calls.
- Embed generator route in dashboard.

Deliverable: secure generation inside dashboard.

## Phase 2 - Draft Pipeline Integration (High)

- Implement Save as Draft and Save All.
- Persist generated content into canonical post collection.
- Validate visibility across dashboard views.

Deliverable: full generate -> draft workflow.

## Phase 3 - Onboarding + Workspace Knowledge (Medium)

- Build onboarding wizard and source ingestion.
- Add ingestion status UX.
- Generate with workspace-grounded retrieval.

Deliverable: scalable multi-tenant generation foundation.

## Phase 4 - Optimization and Feedback Loop (Low/Future)

- Capture post edits/performance for improvement loop.
- Add usage/cost controls and quality analytics.
- Add per-workspace AI configuration controls.

Deliverable: continuously improving content quality.

---

## 12) Migration Checklist

From generator repo:

- migrate core UI components into dashboard module
- refactor `App.tsx` orchestration into `GeneratorView`
- convert styling from Tailwind utility usage to dashboard CSS system
- move `geminiService.ts` logic server-side
- merge/align shared types

Do not migrate:

- empty/dead components (`MultiPlatformPreview.tsx`, `HyperlinkedText.tsx`)

---

## 13) Risks and Mitigations

1. **Schema mismatch** -> contract tests + mapping matrix before implementation.
2. **Duplicate draft creation** -> idempotency keys for save operations.
3. **Latency from Cloud Functions** -> optimize function config, optional min instances.
4. **Styling migration overhead** -> phased UI parity approach.
5. **Tenant leakage risk** -> strict workspace checks in all endpoints.
6. **Cost growth** -> per-workspace quotas, telemetry, and guardrails.

---

## 14) Success Criteria

- Generator available inside dashboard for authorized roles.
- Gemini API key never exposed in frontend.
- Generated posts saved directly as dashboard drafts with correct workspace.
- Saved posts visible in posts list/calendar/dashboard without manual steps.
- Weekly planner can batch-save as drafts.
- Workspace isolation and role enforcement verified.
- Existing dashboard workflows remain stable.

---

## 15) Open Decisions to Resolve Before PRD Lock

1. Store `strategicGoal` on post or generation metadata only?
2. Add `x` platform in dashboard MVP or defer?
3. Keep static `brandConfig` in MVP or make workspace-configurable immediately?
4. Save AI metadata in `posts.aiMeta` or side collection?
5. Planner output defaults: unscheduled drafts or auto-assigned dates?

---

## 16) PRD Readiness Inputs

Required artifacts for PRD finalization:

1. Dashboard schema snapshot and TypeScript types.
2. Existing post create/update service signatures.
3. Auth and role enforcement details at API/function layer.
4. Environment and deployment constraints for Functions.
5. UX baseline for `/generate` page in dashboard navigation.

With these inputs, this plan can be converted into a full PRD with scope, stories, acceptance criteria, sequence flows, and sprint breakdown.
