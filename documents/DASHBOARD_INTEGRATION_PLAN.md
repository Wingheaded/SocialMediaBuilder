# Integration Plan — AI Content Generator → SocialMediaTracker Dashboard

**Date:** 2026-02-18
**Status:** Draft — Awaiting Review
**Author:** Paulo / Dev Team

---

## 1. Objective

Merge the standalone **AI Content Generator** (this repo) into the existing **SocialMediaTracker** dashboard app so that:

- AI-generated posts flow directly into the tracked content pipeline (Draft → Scheduled → Posted).
- The generator uses the Tracker's Firebase Auth, multi-tenant Firestore, and role system — eliminating the current client-side-only, no-auth architecture.
- API key exposure is resolved by proxying Gemini calls through Firebase Cloud Functions.
- Users get a single, unified tool for both **creating** and **managing** social media content.

---

## 2. Current State Summary

### 2.1 AI Content Generator (this repo)

| Aspect | Detail |
|---|---|
| **Stack** | React 19, TypeScript, Vite, Tailwind CDN |
| **AI SDK** | `@google/genai` (Gemini) — called directly from the browser |
| **Auth** | None |
| **Database** | None — all state is in-memory, lost on refresh |
| **Platforms** | LinkedIn, Instagram, Facebook, X |
| **Flows** | Single Post, Quick Inspiration, Weekly Planner |
| **Key files** | `App.tsx`, `services/geminiService.ts`, `config/brandConfig.ts`, `data/inspirationSources.ts` |

### 2.2 SocialMediaTracker (target app)

| Aspect | Detail |
|---|---|
| **Stack** | React 19, TypeScript, Vite, Firebase SDK, react-router-dom, CSS (no Tailwind) |
| **Auth** | Firebase Auth (Google Sign-In), role-based (admin / editor / viewer) |
| **Database** | Firestore — multi-tenant: `clients/{clientId}/posts/{postId}` |
| **Backend** | Cloud Functions (Node.js) — CSV import, workspace provisioning |
| **Platforms** | LinkedIn, Instagram, Facebook, TikTok, YouTube |
| **Views** | Dashboard, Posts List, Calendar, Settings, Import, Workspaces |
| **Security** | Firestore rules enforce tenant isolation, role checks |
| **Environments** | DEV / STAGING / PROD (3 separate Firebase projects) |

---

## 3. Integration Strategy

### Approach: Embed the Generator as a new route inside SocialMediaTracker

The generator becomes a **new feature module** within the existing dashboard — not a separate app.

```
SocialMediaTracker/web/src/
├── components/
│   ├── ai-generator/         ← NEW: migrated from Content Generator
│   │   ├── GeneratorView.tsx        (replaces App.tsx orchestration)
│   │   ├── PlatformSelector.tsx
│   │   ├── StrategicGoalSelector.tsx
│   │   ├── InputArea.tsx
│   │   ├── PostPreview.tsx
│   │   ├── WeeklyPlanner.tsx
│   │   ├── DailyPostCard.tsx
│   │   ├── ViewPostModal.tsx
│   │   ├── RegenerateModal.tsx
│   │   └── InspirationSources.tsx
│   ├── dashboard/
│   ├── posts/
│   ├── calendar/
│   └── ...
├── services/
│   ├── posts.ts              (existing — will be extended)
│   └── gemini.ts             ← NEW: thin client calling Cloud Function
├── config/
│   └── brandConfig.ts        ← NEW: migrated as-is
├── data/
│   └── inspirationSources.ts ← NEW: migrated as-is
└── ...
```

A new route `/generate` joins the existing router in `App.tsx`.

---

## 4. Key Architecture Decisions

### 4.1 Gemini API — Backend Proxy (Critical)

**Problem:** The current generator exposes the Gemini API key in the frontend bundle.

**Solution:** Move all Gemini calls to a new Cloud Function.

```
[Browser]  →  POST /generateContent  →  [Cloud Function]  →  [Gemini API]
                                              ↓
                                     verify Firebase Auth token
                                     check workspace membership
                                     call Gemini with server-side key
                                     return structured response
```

**New Cloud Function:** `generateAIContent`
- Accepts: `{ platform, goal, inputType, content, ctaLink?, webSearch?, generateImage?, previousPost? }`
- Validates: Firebase Auth token + workspace membership
- Calls: Gemini with the same prompt logic currently in `geminiService.ts`
- Returns: `{ postContent, suggestedImagePrompt, imageUrl? }`

### 4.2 Data Model Mapping

The generated content must map to the Tracker's existing `Post` type:

| Generator Field | Tracker Post Field | Notes |
|---|---|---|
| `platforms[platform]` | `copy` | The generated text body |
| `platform` | `platform` | Same enum values (align `'x'` ↔ add to Tracker) |
| — | `status` | Defaults to `'draft'` on save |
| — | `brandId` | User selects from workspace brands |
| `imageUrl` | `media.url` | If AI-generated or uploaded |
| `imageType` | `media.type` | Map to `'url'` or `'storage'` |
| — | `format` | Inferred or user-selected (image, carousel, text, etc.) |
| — | `month` | Derived from current date or user-selected |
| — | `title` | User provides or auto-generated summary |
| `source.url` | `changeNotes` | Optional: store the inspiration source reference |

### 4.3 Platform Enum Alignment

| Generator | Tracker | Action Needed |
|---|---|---|
| `linkedin` | `linkedin` | ✅ Match |
| `instagram` | `instagram` | ✅ Match |
| `facebook` | `facebook` | ✅ Match |
| `x` | — | ⚠️ Add `'x'` to Tracker's `Platform` type |
| — | `tiktok` | ✅ Already in Tracker |
| — | `youtube` | ✅ Already in Tracker |

### 4.4 Strategic Goals — New Concept for Tracker

The Tracker doesn't currently have a `strategicGoal` field. Two options:

**Option A (recommended):** Add an optional `strategicGoal` field to the `Post` type. This metadata enriches content tracking without breaking existing functionality.

**Option B:** Keep strategic goal as a generator-only concept — it influences the prompt but isn't stored on the post.

### 4.5 Authentication & Authorization

The generator inherits the Tracker's existing auth stack:
- Firebase Auth (Google Sign-In)
- Workspace membership check
- Role-based access: only `admin` and `editor` roles can access the generator

### 4.6 Brand Config & Prompt System

`brandConfig.ts` currently hardcodes a single brand identity (Traços Interiores). For multi-tenant support:

**Option A (MVP):** Keep `brandConfig.ts` as a static config, shared across all workspaces. The AI persona is the same for everyone.

**Option B (future):** Make brand config workspace-specific, stored in Firestore at `clients/{clientId}/settings/aiConfig`. Each workspace can customize the AI persona, tone, and partner brands.

---

## 5. Phased Implementation Plan

### Phase 1 — Backend Proxy & Core Migration (Priority: High)

> Goal: Generator components live inside the Tracker, Gemini calls are secure.

| # | Task | Details |
|---|---|---|
| 1.1 | Create Cloud Function `generateAIContent` | Port prompt-building and Gemini API logic from `geminiService.ts` |
| 1.2 | Create Cloud Function `generateAIImage` | Separate function for image generation via Gemini |
| 1.3 | Create client-side service `services/gemini.ts` | Thin wrapper that calls the Cloud Functions with Firebase Auth token |
| 1.4 | Migrate generator components | Copy all components into `components/ai-generator/`, adapt imports |
| 1.5 | Create `GeneratorView.tsx` | New page component replacing the generator's `App.tsx` orchestration |
| 1.6 | Add `/generate` route | Register in Tracker's `App.tsx` router, protected by editor+ role |
| 1.7 | Add sidebar navigation | "AI Generator" link in the Tracker's `AppShell` sidebar |
| 1.8 | Re-style components | Adapt from Tailwind CDN to the Tracker's CSS system (CSS variables, `global.css`) |

### Phase 2 — Save-to-Dashboard Flow (Priority: High)

> Goal: Generated posts can be saved directly into the Tracker's Firestore pipeline.

| # | Task | Details |
|---|---|---|
| 2.1 | Add "Save as Draft" button to `PostPreview` | Writes generated content to `clients/{clientId}/posts` |
| 2.2 | Add brand selector to generator flow | User picks brand from workspace brands before/after generating |
| 2.3 | Add format selector | User selects post format (image, carousel, video, text) |
| 2.4 | Map generated content to `Post` type | Use the mapping table from §4.2 |
| 2.5 | Handle Instagram structured content | Split `{ caption, hashtags }` into `copy` + `platformMeta` |
| 2.6 | Image upload to Firebase Storage | AI-generated images get uploaded and stored as `media` references |
| 2.7 | Weekly planner → batch save | "Save All" action creates 5 draft posts in one batch |

### Phase 3 — Weekly Planner Deep Integration (Priority: Medium)

> Goal: The planner works with the Tracker's calendar and scheduling system.

| # | Task | Details |
|---|---|---|
| 3.1 | Auto-assign `scheduledFor` dates | Weekly planner posts get dates based on workspace cadence settings |
| 3.2 | Planner ↔ Calendar sync | Saved planner posts appear immediately in the Calendar view |
| 3.3 | Regenerate from post drawer | Allow regenerating a post's copy directly from the Tracker's post detail drawer |

### Phase 4 — Advanced Features (Priority: Low / Future)

| # | Task | Details |
|---|---|---|
| 4.1 | Per-workspace AI config | Store brand persona, tone, and prompt rules in Firestore settings |
| 4.2 | Inspiration sources per workspace | Move `inspirationSources.ts` data to Firestore |
| 4.3 | AI generation history | Track generation attempts per post (for audit and iteration) |
| 4.4 | Add `'x'` platform support to Tracker | Extend `Platform` type, add platform-specific validation |
| 4.5 | Content variations | Generate multiple versions per post, let user pick the best |

---

## 6. File Migration Checklist

Files to migrate from this repo → SocialMediaTracker:

| Source (this repo) | Destination | Action |
|---|---|---|
| `components/PlatformSelector.tsx` | `web/src/components/ai-generator/` | Copy + adapt |
| `components/StrategicGoalSelector.tsx` | `web/src/components/ai-generator/` | Copy + adapt |
| `components/InputArea.tsx` | `web/src/components/ai-generator/` | Copy + adapt |
| `components/PostPreview.tsx` | `web/src/components/ai-generator/` | Copy + adapt + add save |
| `components/InspirationSources.tsx` | `web/src/components/ai-generator/` | Copy + adapt |
| `components/WeeklyPlanner.tsx` | `web/src/components/ai-generator/` | Copy + adapt |
| `components/DailyPostCard.tsx` | `web/src/components/ai-generator/` | Copy + adapt |
| `components/ViewPostModal.tsx` | `web/src/components/ai-generator/` | Copy + adapt |
| `components/RegenerateModal.tsx` | `web/src/components/ai-generator/` | Copy + adapt |
| `services/geminiService.ts` | `functions/` (Cloud Function) | Rewrite for server-side |
| `config/brandConfig.ts` | `web/src/config/` | Copy (adapt later) |
| `data/inspirationSources.ts` | `web/src/data/` | Copy |
| `types.ts` | Merge into `web/src/types/index.ts` | Merge enums |
| `utils/textFormatters.ts` | `web/src/utils/` | Copy |

**Files NOT migrated (dead/obsolete):**
- `components/MultiPlatformPreview.tsx`
- `components/HyperlinkedText.tsx`

---

## 7. Styling Strategy

The Tracker uses **vanilla CSS with CSS variables**. The Generator currently uses **Tailwind via CDN**.

**Migration approach:**
1. Convert all Tailwind utility classes to vanilla CSS in a new `ai-generator.css` stylesheet.
2. Use the Tracker's existing design tokens (color variables, typography, spacing).
3. Ensure dark mode compatibility via the Tracker's `ThemeContext`.

---

## 8. Open Decisions (Require Discussion)

| # | Question | Options |
|---|---|---|
| 1 | Should `strategicGoal` be stored on the post? | A: Yes, add to Post type / B: Generator-only concept |
| 2 | Should brand config be per-workspace from day one? | A: Static config for MVP / B: Firestore-based per workspace |
| 3 | Should the `'x'` (Twitter) platform be added to the Tracker now? | A: Yes / B: Not for MVP |
| 4 | Should inspiration sources be Firestore-managed per workspace? | A: Static file for MVP / B: Firestore from the start |
| 5 | Where should AI-generated images be stored? | A: Firebase Storage (per workspace path) / B: Base64 in Firestore (not recommended) |
| 6 | Should the Weekly Planner auto-assign real schedule dates? | A: Yes, respect workspace cadence / B: Save as drafts without dates |

---

## 9. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Gemini API costs increase with more users | Medium | Rate-limit per workspace; add usage tracking |
| Styling migration is time-consuming | Medium | Phase it — functional first, polish second |
| Prompt quality varies across brand contexts | Medium | Start with static brandConfig; iterate based on output quality |
| Cloud Function cold starts add latency | Low | Use min-instances for the generation function |
| OCR/PDF logic is complex to port | Low | Port as-is; consolidate duplicated logic (InputArea + RegenerateModal) |

---

## 10. Success Criteria

- [ ] AI generator accessible from the Tracker sidebar (editor+ roles only)
- [ ] Gemini API key is **never** exposed in the frontend bundle
- [ ] Generated posts can be saved as drafts into the active workspace
- [ ] Saved posts appear in the Posts List, Calendar, and Dashboard views
- [ ] Weekly Planner generates 5 posts that map to correct workspace brands
- [ ] Authentication and workspace isolation are enforced for all AI operations
- [ ] Existing Tracker functionality is unaffected by the integration

---

## Next Step

Once this plan is reviewed and approved, we will formalize it into a **Product Requirements Document (PRD)** with acceptance criteria, wireframes references, and a detailed sprint plan.
