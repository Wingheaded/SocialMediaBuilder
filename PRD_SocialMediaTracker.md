# Product Requirements Document (PRD)
**Product Name:** Paulo Company – LinkedIn Content Tracker  
**Version:** 1.0 (MVP)  
**Owner:** Paulo’s Company  
**Platform:** Web (Desktop-first, responsive)  
**Infrastructure:** Firebase + Google Cloud

---

## 1. Purpose & Vision

### 1.1 Problem Statement
Paulo’s company currently tracks LinkedIn content planning, publishing, and errors using a Google Sheet. While functional, this approach:
- Lacks structured workflows and validation
- Has no audit trail or accountability
- Makes scheduling, filtering, and status tracking error-prone
- Does not scale well as volume and team size grow

### 1.2 Product Vision
Build a **single-purpose internal web app** that replaces the spreadsheet as the primary operational tool for:
- Planning LinkedIn posts
- Tracking post status and publishing metadata
- Centralizing media references
- Reducing posting errors
- Providing visibility across brands and months

This is **not** a social media management suite. It is a **content operations tracker**, optimized for clarity, traceability, and speed.

---

## 2. Goals & Non-Goals

### 2.1 Goals (MVP)
- Replace spreadsheet usage for daily operations
- Maintain 1:1 compatibility with existing sheet data
- Enable fast filtering, editing, and validation
- Provide a clear workflow from Draft → Posted
- Run fully inside Google’s ecosystem (Firebase)

### 2.2 Non-Goals (Explicitly Out of Scope for MVP)
- Automatic posting to LinkedIn
- Engagement analytics (likes, impressions, comments)
- AI copy generation
- Multi-platform posting (Instagram, Facebook, etc.)

---

## 3. Target Users & Roles

### 3.1 User Roles
**Admin**
- Can manage users
- Can import data
- Can delete posts
- Can edit all fields

**Editor**
- Can create and edit posts
- Can change status
- Cannot delete posts or manage users

**Viewer**
- Read-only access

---

## 4. Functional Requirements

### 4.1 Authentication & Access
- Firebase Authentication
- Google Sign-In
- Optional domain restriction (e.g. `@company.com`)
- Role-based access control enforced via Firestore rules

---

### 4.2 Core Entity: Post

Each post represents **one LinkedIn post**, mapped directly from the spreadsheet.

#### 4.2.1 Post Fields (Required)
| Field | Type | Notes |
|---|---|---|
| postId | String | Human-readable (e.g. P001) |
| month | String | Matches sheet (“Janeiro”, “Fevereiro”, etc.) |
| platform | String | Fixed to “LinkedIn” for MVP |
| format | String | Image, Video, Carousel, etc. |
| brandType | String | Vibia, Ecocero, GreenArea, Kettal |
| title | String | Internal reference |
| copy | Text | Full LinkedIn copy |
| status | Enum | Draft, Ready, Scheduled, Posted, Error |
| updatedAt | Timestamp | Auto-managed |
| updatedBy | String | User ID or email |

#### 4.2.2 Optional / Conditional Fields
| Field | Type | Condition |
|---|---|---|
| media | Object | Drive link or Firebase Storage reference |
| changeNotes | Text | Manual notes (mirrors sheet usage) |
| scheduledFor | Timestamp | Required if status = Scheduled |
| postedAt | Timestamp | Required if status = Posted |
| linkedinUrl | String | Required if status = Posted |
| error | Text | Required if status = Error |

---

### 4.3 Posts List View (Primary Screen)

**Purpose:** High-speed content management.

**Features:**
- Table view with inline editing
- Columns:
  - PostID
  - Month
  - Brand
  - Format
  - Title
  - Status
  - ScheduledFor
  - PostedAt
- Filters:
  - Month
  - Brand
  - Status
  - Format
- Full-text search (Title + Copy)
- Color-coded status badges

**Performance requirement:**  
Initial load under 2 seconds for up to 1,000 posts.

---

### 4.4 Post Detail View (Side Drawer or Page)

**Purpose:** Deep editing and review.

**Contents:**
- Full post copy (editable)
- Media preview or external link
- Status selector
- Date fields (scheduled / posted)
- LinkedIn URL
- Error field
- Change notes
- Validation warnings (see 4.7)

---

### 4.5 Calendar View

**Purpose:** Visual planning and scheduling.

**Features:**
- Monthly and weekly views
- Displays posts using `scheduledFor`
- Drag-and-drop to reschedule
- Clicking an item opens Post Detail

**Rules:**
- Only posts with status = Scheduled appear
- Dragging updates `scheduledFor`

---

### 4.6 Dashboard

**Purpose:** Operational overview.

**Metrics (computed in real time):**
- Posts Ready
- Posts Scheduled (this week)
- Posts Posted (this month)
- Posts with Errors

---

### 4.7 Validation & Business Rules

The system must **warn users**, not block them (except where noted).

**Validation Rules:**
- Status = Posted → `postedAt` + `linkedinUrl` required
- Status = Scheduled → `scheduledFor` required
- Status = Error → `error` text required
- Missing media triggers a warning (not blocking)

Warnings are displayed:
- In Post Detail
- As icons in the table view

---

### 4.8 Audit Log (Optional but Recommended)

Every change creates an immutable log entry:
- Post ID
- Field changed
- Old value
- New value
- User
- Timestamp

Stored in a separate `auditLogs` collection.

---

## 5. Data Import & Migration

### 5.1 Initial Import (MVP Requirement)
- Admin uploads CSV exported from Google Sheets
- Cloud Function parses rows
- Field mapping mirrors sheet headers
- Duplicate detection by PostID

### 5.2 Ongoing Sync (Post-MVP)
- Optional manual pull from Google Sheets API
- Conflict resolution required (future scope)

---

## 6. Technical Architecture

### 6.1 Stack
- **Frontend:** React (or equivalent SPA)
- **Backend:** Firebase
- **Database:** Firestore
- **Auth:** Firebase Auth
- **Storage:** Firebase Storage (optional)
- **Hosting:** Firebase Hosting
- **Functions:** Cloud Functions (Node.js)

### 6.2 Firestore Structure
```
/posts/{postId}
/auditLogs/{logId}
/users/{userId}
/brands/{brandId}
```

---

## 7. Security & Compliance

- Auth required for all access
- Role-based Firestore rules
- No public data exposure
- No third-party data sharing

---

## 8. UX & Design Principles

- Desktop-first
- Spreadsheet-like efficiency
- Minimal clicks
- Clear status indicators
- Fast keyboard navigation (future enhancement)

---

## 9. Success Metrics (MVP)

- Spreadsheet no longer used for daily ops
- <5% posts missing required metadata
- Reduced posting errors month-over-month
- Team adoption within first month

---

## 10. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Users keep editing the Sheet | Make app faster & easier |
| Scope creep (analytics, AI, posting) | Explicit roadmap gating |
| Firestore query limits | Predefined indexes |

---

## Confidence Level
0.88

---

## Key Caveats
- This PRD assumes the spreadsheet structure remains stable.
- LinkedIn API integration is deliberately excluded.
- Some UX decisions (drawer vs page) depend on frontend framework choice.
- CSV import assumes clean, well-structured data.



---

# v1.1 – Future Features (Planned Extension)

### Firestore Architecture Constraints (Non-Negotiable)

The Firestore data model must follow these constraints. These are architectural
requirements, not implementation suggestions, and are especially relevant when
development is performed by automated coding agents or external contributors.

Constraints:
- A single root collection: `clients`
- All client-specific data must be stored under `clients/{clientId}`
- No global/shared collections for client data
  (e.g. no root-level `posts`, `brands`, `schedules`)
- User access and permissions are enforced per client, never globally
- Firestore security rules must strictly enforce client isolation
- Any deviation from this structure requires explicit architectural review

These constraints exist to guarantee tenant isolation, security, scalability,
and safe future automation.


## 11. Multi‑Client / Multi‑Tenant Support

### 11.1 Objective
Extend the platform from a single‑client tool into a **multi‑client (multi‑tenant) platform**, allowing multiple independent clients (e.g. Paulo / Traços Interiores today, other companies tomorrow) to coexist securely within the same application.

Each client acts as an isolated **workspace** with its own data, users, and configuration.

---

### 11.2 Client (Workspace) Entity

A new top‑level entity is introduced:

**Client / Workspace**
- Represents one company or brand group
- Owns posts, brands, users, and settings

**Client fields (example):**
- `clientId` (string, unique)
- `name` (string)
- `slug` (string, URL‑friendly)
- `timezone` (string, e.g. Europe/Lisbon)
- `createdAt` (timestamp)
- `createdBy` (userId)

---

### 11.3 Membership & Roles (Per Client)

Users may belong to **multiple clients**, with different roles per client.

**Membership fields:**
- `userId`
- `role` (admin | editor | viewer)
- `joinedAt`

Roles are enforced **per client**, not globally.

---

### 11.4 Updated Firestore Structure (Multi‑Tenant)

```
/clients/{clientId}
  /members/{userId}
  /posts/{postId}
  /brands/{brandId}
  /settings/{docId}

/auditLogs/{logId}
/users/{userId}
```

All operational data (posts, brands, settings) must exist **inside a client scope**.

---

### 11.5 UX Implications
- Client selector (workspace switcher) visible after login
- Admin‑only ability to create new clients
- Clear visual indication of the active client
- No cross‑client data visibility

---

### 11.6 Security Rules (Conceptual)
- Users can only read/write data within clients where they are members
- Role‑based permissions enforced at the client level
- No shared collections containing client‑specific data

### Authentication vs Authorization Model (Principle)

The system must clearly separate **authentication** from **authorization**.

- **Authentication** is handled exclusively by Firebase Authentication and is responsible only for proving a user’s identity (e.g. Google Sign-In, user ID, email).
- **Authorization** is handled exclusively by Firestore and determines what a user can access or modify.

Authorization rules are applied **per client (workspace)**, not globally.

### Automation & Non-Human Identities (Principle)

The system must support automation and API access using **non-human identities**.

- Automations must authenticate using trusted server-side credentials (e.g. service accounts)
- Automations are treated as first-class identities, equivalent to users
- Each automation identity must be explicitly associated with one or more clients (workspaces)
- Automation identities are assigned roles (admin / editor) **per client**
- No automation identity may have unrestricted or global access
- All automated actions must be auditable and attributable to a specific identity

Automation access must follow the same authorization model as human users to ensure tenant isolation, security, and safe future extensibility.


**Key principles:**
- A user may belong to **multiple clients**, with **different roles per client**
- Roles (admin, editor, viewer) are **scoped to a client**
- No global user role exists
- Firebase Authentication must not be used to store business roles or client membership
- Firestore security rules must enforce access based on client membership and role

This separation is mandatory to ensure correct multi-tenant isolation, scalability, and safe future automation.

---

## 12. Advanced Scheduling & Auto‑Adjusting Dates

### 12.1 Objective
Enable **dynamic scheduling** where posts belong to a sequence and automatically reflow when dates change, based on defined cadence rules.

This supports editorial planning scenarios such as:
- Fixed posting frequency (e.g. every 2 days)
- Weekly patterns (e.g. Monday / Wednesday / Friday)
- Campaign‑based sequences

---

### 12.2 New Scheduling Concepts

#### 12.2.1 Schedule Group
A **Schedule Group** represents a logical sequence of posts that should maintain relative spacing.

**New fields added to Post:**
- `scheduleGroupId` (string)
- `orderIndex` (number)

Posts sharing the same `scheduleGroupId` are considered part of the same sequence.

---

#### 12.2.2 Cadence Definition
Cadence defines how dates are spaced inside a schedule group.

**Cadence field (object):**
- `type`: "every_n_days" | "weekly_days"
- `n`: number (if every_n_days)
- `days`: array of weekday numbers (if weekly_days, 0–6)

Examples:
- Every 2 days
- Mondays, Wednesdays, Fridays

---

#### 12.2.3 Anchor & Reflow Behavior

When a post date is edited, the system recalculates other dates according to the selected mode.

**Anchor mode field:**
- `anchorMode`:
  - `shift_following` (default)
  - `shift_all`
  - `fixed_except_manual`

**Pinning field:**
- `isPinned` (boolean)

Pinned posts are excluded from automatic movement unless explicitly overridden.

---

### 12.3 Reflow Logic (Deterministic)

When a scheduled date is changed:
1. Identify the post’s `scheduleGroupId`
2. Sort posts by `orderIndex`
3. Apply cadence rules forward (and optionally backward)
4. Recalculate `scheduledFor` values
5. Persist changes in a single batch/transaction
6. Write audit log entries for all affected posts

---

### 12.4 UX Requirements for Scheduling
- Editing a scheduled date triggers a **preview modal**
- Modal shows:
  - Number of affected posts
  - Old date → new date comparison
- User must confirm before applying changes
- Option to pin/unpin individual posts

---

### 12.5 Validation & Warnings
- Warn when a reflow causes posts to overlap or cluster too closely
- Warn when cadence pushes posts outside the selected month
- All warnings are non‑blocking but visible

---

## 13. Versioning & Backward Compatibility

- v1.0 behavior remains valid for posts without schedule groups
- Advanced scheduling is opt‑in
- Single‑client usage is treated as a client with one workspace

---

## 14. Updated Success Metrics (Post‑v1.1)

- Ability to manage multiple clients without data leakage
- Reduced manual rescheduling effort
- Predictable, explainable schedule changes
- No accidental cross‑client access incidents



---

## 15. Multi-Platform Social Support (LinkedIn, Instagram, Facebook, TikTok, YouTube)

### 15.1 Objective
Extend the platform from a LinkedIn-only tracker to a **multi-platform content tracker** supporting the following platforms initially:
- LinkedIn
- Instagram
- Facebook
- TikTok
- YouTube

The system must allow posts to be planned, scheduled, and tracked per platform while preserving a consistent workflow across platforms.

---

### 15.2 Data Model Changes

#### 15.2.1 Platform Field Expansion
The existing `platform` field (currently fixed to “LinkedIn” in v1.0) becomes an enum with allowed values:
- `LINKEDIN`
- `INSTAGRAM`
- `FACEBOOK`
- `TIKTOK`
- `YOUTUBE`

#### 15.2.2 Platform-Specific Metadata
Certain platforms require additional fields. These must be stored in a flexible structure to avoid bloating the base post schema.

**Add optional field:** `platformMeta` (object)

Examples (non-exhaustive):
- Instagram: `caption`, `hashtags`, `reelAudioRef`, `aspectRatio`
- TikTok: `caption`, `soundRef`, `hashtags`
- YouTube: `title`, `description`, `tags`, `thumbnailRef`, `videoCategory`
- Facebook: `text`, `linkPreviewOverride`
- LinkedIn: `copy`, `documentCarouselRef`

The base workflow fields (status, scheduledFor, postedAt, url, error) remain consistent across platforms.

---

### 15.3 Media Handling Rules

#### 15.3.1 Media Types
The `format` field must support platform-relevant values, at minimum:
- Image
- Carousel
- Video
- Reel / Short (where applicable)
- Story (optional, future)

#### 15.3.2 Aspect Ratio & File Constraints (Warnings)
The app must provide non-blocking warnings when media appears incompatible with common platform expectations (e.g., 9:16 video for TikTok/Reels/Shorts).

---

### 15.4 UI/UX Changes

#### 15.4.1 Filters & Views
- Add Platform as a first-class filter in table and dashboard views
- Allow grouped views by platform (e.g., platform tabs or chips)

#### 15.4.2 Post Editor
- Show platform-specific fields conditionally based on selected platform
- Provide a compact preview template per platform (optional)

---

### 15.5 Scheduling Interactions (With Multi-Platform)

Scheduling must support:
- Independent scheduling per platform per post (simpler MVP)

**Option A (Recommended for v1.1/v1.2):** One post = one platform entry.
- Clear, simpler scheduling, fewer edge cases.

**Option B (Future):** One “content item” publishes to multiple platforms.
- Requires a new parent entity (e.g., `contentItems`) with child `platformPosts`.

For v1.1, implement **Option A** to keep scope controlled.

---

### 15.6 URL Field Standardization
Replace `linkedinUrl` with a platform-agnostic field:
- `publishedUrl` (string)

Validation update:
- Status = Posted → `postedAt` + `publishedUrl` required

---

### 15.7 Client-Level Platform Settings
Each client may enable/disable platforms.

**Client setting (example):**
- `enabledPlatforms`: [LINKEDIN, INSTAGRAM, ...]

UI must restrict platform choices to enabled platforms for the active client.


---

## 16. API & Automation Layer

### 16.1 Objective
Provide a secure, programmatic **API layer** that allows internal tools, scripts, and automation platforms (e.g. Make, n8n, custom services) to interact with the platform.

The API must respect:
- Multi-client (multi-tenant) isolation
- Role-based permissions
- Multi-platform post structure

This API is **data- and workflow-oriented**, not a social network publishing API.

---

### 16.2 Architecture Overview

**Recommended implementation:**
- Google Cloud Functions (HTTP-triggered) for MVP
- Optional migration to Cloud Run if traffic or complexity grows

**Responsibilities:**
- Validate authentication and authorization
- Enforce client-level access
- Perform Firestore reads/writes
- Execute scheduling logic (e.g. reflow)
- Emit automation events

The API acts as the **only trusted write layer** for automated actions.

---

### 16.3 Authentication & Authorization Model

#### 16.3.1 Authentication
- All API requests must include a valid **Firebase Authentication token**
- Tokens may represent:
  - A human user (via Google Sign-In)
  - A service account / automation identity

Tokens are verified server-side using Firebase Admin SDK.

---

#### 16.3.2 Authorization

Authorization is enforced per request:
- Extract `clientId` from the request path
- Verify caller is a member of the client
- Verify role permissions (admin / editor / viewer)

No API endpoint may operate without explicit client scoping.

---

### 16.4 API Conventions

- Base path: `/v1`
- All endpoints are **client-scoped**
- JSON request/response bodies
- ISO 8601 timestamps

Example client-scoped path:
```
/v1/clients/{clientId}/posts
```

---

### 16.5 Core Endpoints (Initial Set)

#### 16.5.1 Posts
- `GET /v1/clients/{clientId}/posts`
  - Query params: `status`, `platform`, `month`, `brandType`, `scheduleGroupId`

- `POST /v1/clients/{clientId}/posts`
  - Create a new post

- `PATCH /v1/clients/{clientId}/posts/{postId}`
  - Partial update (status, copy, dates, metadata)

- `DELETE /v1/clients/{clientId}/posts/{postId}` (admin only)

---

#### 16.5.2 Publishing & Status Transitions

- `POST /v1/clients/{clientId}/posts/{postId}/mark-posted`
  - Body: `{ postedAt, publishedUrl }`

- `POST /v1/clients/{clientId}/posts/{postId}/mark-error`
  - Body: `{ error }`

---

#### 16.5.3 Scheduling & Reflow

- `POST /v1/clients/{clientId}/schedule-groups/{groupId}/reflow`
  - Recalculate scheduled dates based on cadence and anchor rules

---

#### 16.5.4 Imports & Bulk Operations

- `POST /v1/clients/{clientId}/imports/csv` (admin only)
- `POST /v1/clients/{clientId}/posts/bulk-update` (admin/editor)

---

#### 16.5.5 Audit & Diagnostics

- `GET /v1/clients/{clientId}/audit`
  - Optional filters: `postId`, `userId`, `dateRange`

---

### 16.6 Rate Limiting & Abuse Protection

Initial rate limits (configurable):
- 60 requests/minute per user token
- 300 requests/minute per client

Rate limiting is enforced at the API layer and logged for monitoring.

---

### 16.7 Idempotency & Safety

- Write endpoints should support **idempotency keys** where applicable
- Bulk operations must be atomic or fail cleanly
- Partial failures must be reported explicitly

---

### 16.8 Event Hooks & Automation Triggers

The platform emits **internal events** that can be consumed by automation workflows.

#### 16.8.1 Event Transport
- Google Pub/Sub (internal)
- Optional HTTP webhooks (future)

---

#### 16.8.2 Core Events

- `post.created`
- `post.updated`
- `post.status_changed`
- `post.scheduled`
- `post.posted`
- `post.error`
- `schedule.reflowed`

Each event payload includes:
- `clientId`
- `postId`
- `platform`
- `previousState`
- `newState`
- `timestamp`

---

### 16.9 Automation Use Cases (Examples)

- Auto-notify Slack/Email when a post enters `Error`
- Trigger reminders when posts remain in `Ready` too long
- Sync posts into BI or reporting tools
- Trigger asset processing when media is attached

---

### 16.10 API Versioning & Evolution

- Versioned endpoints (`/v1`, `/v2`)
- Backward compatibility maintained within a major version
- Breaking changes require new major version

---

### 16.11 Security & Compliance Notes

- No cross-client data exposure
- All automation identities are auditable
- API access is logged and traceable per client and user

---

### 16.12 Non-Goals (API Scope)

- Direct publishing to social networks
- Reading engagement metrics from platforms
- Bypassing UI validation rules

