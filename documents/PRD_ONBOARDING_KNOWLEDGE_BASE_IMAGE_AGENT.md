# Product Requirements Document (PRD)

## Product
AI Content Generator - Onboarding, Company Voice, Knowledge Base, and Post-Aware Image Agent

## Date
2026-02-27

## Status
Draft for implementation

---

## 1. Executive Summary

This PRD defines the final-version feature set to evolve the current generator from a static, single-brand app into a multi-tenant, user-configurable product.

The new capabilities are:

1. First-login onboarding for company setup and brand voice customization.
2. A company knowledge base built from user-provided documents and URLs.
3. Hard limits for knowledge ingestion to prevent system overload.
4. Retrieval-grounded post generation using the company knowledge base.
5. A dedicated image agent that reads the generated post and then creates an aligned image brief before image generation.

This work shifts generation from static prompts and static source lists to workspace-specific, persistent, and auditable generation flows.

---

## 2. Problem Statement

The current app has strong generation UX but lacks production foundations:

1. No authentication or user/company persistence.
2. Hardcoded brand voice and hardcoded inspiration sources.
3. No custom onboarding path for first-time users.
4. No persistent knowledge ingestion and retrieval layer.
5. Image generation is prompt-driven but not explicitly governed by a dedicated post-aware image planning step.

As a result, outputs are not reliably tailored to each company, and the app is not ready for scalable, multi-company adoption.

---

## 3. Goals and Non-Goals

## 3.1 Goals

1. Enable first-time users to configure their company profile and brand voice.
2. Allow users to upload documents and add URLs to create a knowledge base.
3. Enforce ingestion limits so data volume stays controlled.
4. Generate posts grounded in ingested company knowledge.
5. Generate images through a two-step process: post generation, then image briefing, then image generation.
6. Preserve and extend existing single-post and weekly-planner UX.

## 3.2 Non-Goals (MVP)

1. Fully automated website crawling of entire domains.
2. Complex permission hierarchies beyond existing role model.
3. Cross-workspace knowledge sharing.
4. Video generation.
5. Full analytics suite for content performance optimization.

---

## 4. Personas

1. Founder / Business Owner
   - Wants fast setup and authentic brand voice.
   - Needs posts that reflect company language and expertise.

2. Marketing Manager
   - Needs repeatable, quality outputs with clear source grounding.
   - Needs controls over style, CTAs, and messaging boundaries.

3. Content Operator
   - Needs easy upload and management of docs/URLs.
   - Needs clear processing status and actionable error messages.

---

## 5. User Stories

1. As a first-time user, I want to complete onboarding so the app understands my company and voice.
2. As a user, I want to upload documents and URLs so generation is based on my own knowledge.
3. As a user, I want clear limits for uploads so I know what is allowed.
4. As a user, I want posts to reference ideas from my uploaded sources so outputs feel specific and credible.
5. As a user, I want image generation to reflect the final post so visuals are aligned with message and tone.
6. As a user, I want to regenerate text-only or image-only so I can iterate faster.

---

## 6. Current State Summary

From the current codebase:

1. App state is in-memory (`App.tsx`) and resets on refresh.
2. Prompt personality is static (`config/brandConfig.ts`).
3. Inspiration sources are static (`data/inspirationSources.ts`).
4. Generation runs client-side through Gemini SDK (`services/geminiService.ts`).
5. Optional image generation exists, but not as a dedicated image-agent workflow.

Implication: new requirements require persistent backend-backed architecture and retrieval-augmented generation.

---

## 7. Scope

## 7.1 In Scope

1. First-login onboarding flow with completion gating.
2. Company profile and voice configuration persistence.
3. Knowledge source management (documents + URLs).
4. Ingestion pipeline (parse, clean, chunk, embed, index).
5. Retrieval-grounded post generation pipeline.
6. Image Director Agent step before image generation.
7. Admin/editor controls for knowledge operations.
8. End-to-end audit metadata for generation and source usage.

## 7.2 Out of Scope

1. Auto-translating all knowledge assets to multiple languages.
2. Long-term autonomous optimization loops.
3. Full BI dashboards for token/cost analytics (basic telemetry only in MVP).

---

## 8. Functional Requirements

## 8.1 Authentication and First Login Detection

1. The system must identify first login for each user.
2. If onboarding is incomplete, generation views must be blocked and onboarding shown.
3. Returning users with completed onboarding must skip onboarding.

## 8.2 Onboarding Wizard

Required steps:

1. Company basics:
   - company name
   - website
   - industry
   - preferred language
2. Voice setup:
   - tone profile
   - audience description
   - preferred writing style
   - taboo words/phrases
   - CTA style
3. Knowledge setup:
   - upload documents
   - add URLs
4. Readiness:
   - show ingestion status (`incomplete`, `processing`, `ready`)
   - allow generation only at `ready`

## 8.3 Knowledge Base Management

1. Users must add sources as documents or URLs.
2. Each source must show status, type, size, token estimate, created date, and processing errors (if any).
3. Users must be able to delete or retry failed sources.
4. Duplicate detection must run by checksum/content signature.

## 8.4 Ingestion Limits and Guardrails

System must enforce server-side limits. Default MVP limits:

1. `maxDocuments = 20`
2. `maxUrls = 50`
3. `maxFileSizeMb = 10`
4. `maxPdfPages = 80`
5. `maxKnowledgeTokens = 1_500_000`

Behavior:

1. Limit errors must be explicit and user-readable.
2. Over-limit uploads must be rejected before processing starts.
3. Admin-configurable limits per plan/tier are supported by schema, even if UI is deferred.

## 8.5 Retrieval-Grounded Post Generation

1. Generation must retrieve relevant chunks from the company KB before writing.
2. Prompt context must include:
   - company voice settings
   - selected platform and goal
   - user input/topic
   - top-K retrieved chunks
3. Output must preserve existing platform-specific formats.
4. URL safety constraints must still apply.
5. Generation metadata must store source references used for each post.

## 8.6 Image Director Agent and 2-Step Image Flow

Mandatory flow:

1. Generate final post text.
2. Run Image Director Agent on final post text + voice profile.
3. Agent returns structured `imageBrief`.
4. Generate image from `imageBrief`.
5. Store and return both `imageBrief` and image URL/base64 payload (based on backend strategy).

Image brief schema (minimum):

1. subject
2. visual_metaphor
3. composition
4. palette
5. lighting
6. mood
7. negative_constraints

## 8.7 Regeneration Controls

1. Regenerate text only.
2. Regenerate image only (re-use post text).
3. Regenerate both text and image.

## 8.8 Planner Compatibility

1. Weekly planner must use retrieval-grounded generation, not static source list.
2. Planner items must capture source references and image-brief metadata.

## 8.9 Smart Inspiration Suggestions (Brand-Aligned)

The "Inspire-se nestas fontes" area and "Novas sugestoes" action must no longer use static generic sources.
Suggestions must be dynamically generated from the user's company identity and activity context.

Requirements:

1. The system must generate suggestion cards based on:
   - company profile (industry, services, positioning)
   - configured brand voice
   - knowledge base content (documents + URLs)
   - recent generated posts (to avoid repetition)
2. "Novas sugestoes" must refresh with new, non-repetitive topics connected to company activity.
3. Each suggestion must include:
   - topic title
   - rationale (why relevant for this brand now)
   - suggested platform angle (LinkedIn/Instagram/Facebook/X)
   - optional source anchors (KB sources used)
4. Suggestions must prioritize brand relevance over general trendiness.
5. If KB is insufficient, fallback behavior must:
   - use company profile + voice only
   - show a "low knowledge confidence" indicator.

Ranking and diversity constraints:

1. Relevance score must consider semantic similarity to:
   - company activity pillars
   - voice and strategic goals
2. Novelty score must penalize overlap with recent suggestions/posts.
3. Diversity rules must ensure mixed topic clusters across consecutive refreshes.
4. Max repeat threshold: no near-duplicate topic in the last N suggestions (default N=20).

Operational behavior:

1. Initial suggestions load when generator opens (if workspace is ready).
2. "Novas sugestoes" triggers a new ranked batch (default 4 cards).
3. Suggested cards can be clicked to prefill generation input and strategic context.
4. Telemetry must track:
   - suggestion click-through rate
   - regenerate rate from suggested topics
   - suggestion-to-final-post conversion.

---

## 9. Non-Functional Requirements

1. Security: No direct client-side model credentials.
2. Multi-tenancy: strict company/workspace isolation for all data and retrieval.
3. Reliability: ingestion and generation failures must be recoverable.
4. Performance:
   - first token latency target for text generation under 12s (p95, excluding heavy web search)
   - image generation status updates every step
5. Observability:
   - request IDs
   - latency metrics
   - failure category metrics
6. Compliance:
   - source provenance and audit trail per generated output.

---

## 10. Data Model Requirements

Required entities:

1. `User`
   - id
   - workspace/company memberships
   - onboarding state

2. `CompanyProfile`
   - company metadata
   - voice settings
   - generation defaults

3. `KnowledgeSource`
   - id, companyId, type (`document|url`)
   - title, status, errorMessage
   - sizeBytes, tokenCount, checksum
   - createdBy, timestamps

4. `KnowledgeChunk`
   - sourceId, chunkText, embeddingVector, metadata

5. `KnowledgeLimits`
   - maxDocuments, maxUrls, maxFileSizeMb, maxPdfPages, maxKnowledgeTokens

6. `GenerationRecord`
   - request input
   - retrieved source IDs
   - generated post
   - image brief
   - image output pointer
   - model/version metadata
   - latency/cost fields

---

## 11. API and Service Contracts (MVP)

Minimum endpoints/functions:

1. `POST /onboarding/start`
2. `POST /onboarding/complete`
3. `GET /company/profile`
4. `PUT /company/profile`
5. `POST /knowledge/documents`
6. `POST /knowledge/urls`
7. `GET /knowledge/sources`
8. `POST /knowledge/sources/{id}/retry`
9. `DELETE /knowledge/sources/{id}`
10. `GET /suggestions/topics`
11. `POST /suggestions/refresh`
12. `POST /generate/post`
13. `POST /generate/image-brief`
14. `POST /generate/image`
15. `POST /generate/post-with-image` (orchestrator endpoint)

Contract requirements:

1. All generation endpoints require authenticated user and workspace context.
2. All responses include structured error codes (`invalid-argument`, `permission-denied`, `resource-exhausted`, `internal`).
3. `post-with-image` must expose step-level status in response or streaming/progress channel.

---

## 12. UX Requirements

## 12.1 New Screens

1. Onboarding Wizard
2. Knowledge Base Manager
3. Company Voice Settings
4. Generation Trace Panel (sources used + image brief preview)

## 12.2 Existing Screen Updates

1. Main generator:
   - replace static source behavior with KB retrieval behavior
   - show retrieval status and source chips
   - replace static inspiration list with dynamic brand-aligned suggestions
2. Planner:
   - show source provenance per post
3. Result panel:
   - show image-generation step status and final brief summary

## 12.3 UX States

1. Empty state: no sources yet.
2. Processing state: ingestion in progress.
3. Ready state: generation enabled.
4. Over-limit state: clear error + suggested actions.

---

## 13. Validation Rules

1. Accepted document types (MVP): `.txt`, `.pdf`.
2. URL format must be valid HTTPS/HTTP.
3. Duplicate source submissions should return a dedupe notice, not a silent failure.
4. File and page limits enforced before expensive processing.
5. Generation request rejected when workspace readiness is below threshold.

---

## 14. Readiness and Gating Logic

A workspace is `ready` when:

1. onboarding profile fields are complete, and
2. minimum source threshold is met (recommended: at least 3 successful sources), and
3. ingestion queue has no blocking errors.

Until `ready`, generate actions are disabled and CTA points to completion steps.

---

## 15. Telemetry and Analytics (MVP)

Track:

1. onboarding start/completion rate
2. source upload/add success and failure rates
3. ingestion latency per source type
4. generation latency (text step, image brief step, image step)
5. regeneration type usage (text-only/image-only/both)
6. over-limit event rates
7. suggestions click-through rate
8. suggestion-to-post conversion rate
9. suggestion novelty and diversity scores

---

## 16. Security and Privacy Requirements

1. Model API keys must never be shipped to frontend.
2. Access control must validate membership and role for every knowledge and generation action.
3. Company data isolation must be enforced in DB rules and service layer.
4. Uploaded files must be stored in workspace-scoped paths.
5. Deleting a source must remove/revoke related retrieval artifacts based on retention policy.

---

## 17. Rollout Plan

## Phase 1
Auth integration, onboarding shell, company profile persistence.

## Phase 2
Knowledge management UI + ingestion pipeline + limits.

## Phase 3
Retrieval-grounded text generation.

## Phase 4
Image Director Agent + 2-step image generation flow.

## Phase 5
Planner and regenerate flows updated for new architecture.

## Phase 6
Hardening: observability, quality checks, cost controls, staged rollout.

---

## 18. Acceptance Criteria

1. First-time users must complete onboarding before generation access.
2. Users can upload docs and add URLs, and see processing status.
3. Source limits are enforced server-side with clear errors.
4. Generated posts are grounded in company KB context.
5. Image generation always runs through post-aware image brief step.
6. Users can regenerate text-only, image-only, or both.
7. Weekly planner works with grounded retrieval and image brief metadata.
8. All generation and ingestion actions are auditable by request/workspace/user.
9. "Novas sugestoes" returns topics aligned with company identity and activity, with no near-duplicates from recent suggestions.

---

## 19. Risks and Mitigations

1. Risk: low-quality or noisy uploaded sources.
   - Mitigation: source quality checks, duplicate detection, min content thresholds.

2. Risk: retrieval misses key context.
   - Mitigation: hybrid retrieval strategy and source diversity constraints.

3. Risk: cost growth with ingestion and image generation.
   - Mitigation: strict limits, quotas, caching, and tiered settings.

4. Risk: onboarding friction reduces activation.
   - Mitigation: progressive setup, quickstart defaults, and clear readiness guidance.

---

## 20. Dependencies

1. Authentication and workspace context provider.
2. Backend functions/services for ingestion and generation.
3. Storage and database with multi-tenant rules.
4. Embeddings/index infrastructure.
5. UI route and navigation integration for onboarding and KB pages.

---

## 21. Open Decisions

1. Final backend stack for production in this repo path (standalone vs integrated host).
2. Final limit values per plan tier.
3. Whether citations are shown directly in UI post preview or in expandable trace panel only.
4. Whether image output is stored as URL-only in MVP or can remain base64 in temporary preview flows.

---

## 22. Definition of Done

This PRD scope is complete when:

1. All functional requirements are implemented and validated in staging.
2. Existing generation UX remains stable while new flows are added.
3. Security model passes auth and workspace-isolation tests.
4. Onboarding-to-generation funnel metrics are instrumented.
5. Product owner signs off on quality of post + image alignment for pilot workspaces.
