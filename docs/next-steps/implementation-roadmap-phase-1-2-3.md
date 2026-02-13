# Social Media Tracker — Implementation Roadmap (Phase 1/2/3)

## Goal
Deliver a secure role-based client portal, post approval workflow, and invite/notification polish in a strict, dependency-safe sequence.

---

## Phase 1 — Role-Based Client Portal Foundation
Estimate: 4–6 dev days  
Depends on: none  
Outcome: Viewer is truly read-only, editor/admin permissions are clear and enforced.

### A1. Centralize role permissions
- Create a single permission map for `admin`, `editor`, `viewer`.
- Replace scattered inline role checks with shared permission helpers.

Acceptance Criteria
- All guarded routes/actions rely on one permission source.
- Viewer cannot create/edit/delete/status-change posts.
- Editor can mutate posts but not admin settings.
- Admin retains full access.

Test Cases
- Viewer role:
  - cannot see or use post mutation controls.
  - cannot access admin-only routes.
- Editor role:
  - can create/edit posts.
  - redirected away from admin routes.
- Admin role:
  - can access all routes and controls.

### A2. Route-level access hardening
- Ensure admin-only routes are blocked for non-admins.
- Keep clear redirect behavior to dashboard.

Acceptance Criteria
- Direct URL access to admin routes by non-admin redirects immediately.
- No broken/blank unauthorized screens.

### A3. Viewer read-only in post surfaces
- Enforce read-only behavior in:
  - posts list toolbar,
  - row actions,
  - post drawer/form buttons,
  - status selectors.

Acceptance Criteria
- Viewer can browse/filter/search, but not mutate.
- No mutation API calls emitted from viewer UI path.

### A4. Dedicated role-adaptive dashboard
- Keep one dashboard route but render role-specific modules:
  - Viewer: read-focused view.
  - Editor/Admin: workflow-focused metrics/actions.

Acceptance Criteria
- Non-admin users do not see admin-sensitive modules.
- Dashboard content is intentional per role.

---

## Phase 2 — Post Approval Workflow
Estimate: 6–9 dev days  
Depends on: Phase 1 complete  
Outcome: Structured approval cycle with comments and auditability.

### B1. Extend status model
Add statuses:
- `pending_approval`
- `approved`
- `rejected`

Keep backward compatibility with existing statuses.

Acceptance Criteria
- New statuses supported in types, badges, filters, forms, dashboard metrics.
- Existing posts remain valid and visible.

### B2. Role-based status transitions
Define and enforce allowed transitions by role (state machine style).

Acceptance Criteria
- Invalid transitions blocked in UI and service layer.
- Rejection requires a comment.

### B3. Approval actions in post detail
- Add Approve/Reject actions where allowed.
- Capture rejection reason.

Acceptance Criteria
- Pending posts can be approved/rejected by allowed roles.
- Reject action without comment is blocked.

### B4. Feedback/comments thread per post
- Add post-level thread with author + timestamp + message.
- Real-time update preferred.

Acceptance Criteria
- Authorized users can view/add comments.
- Empty comments blocked.
- Comments persist and render in order.

### B5. Audit metadata for status transitions
Record:
- `fromStatus`
- `toStatus`
- `changedBy`
- `changedAt`

Acceptance Criteria
- Every transition persists metadata.
- Data is queryable for diagnostics/history.

---

## Phase 3 — Invite UX, Error Handling, Notifications
Estimate: 4–7 dev days  
Depends on: Phase 2 preferred (notification hooks use approval events)  
Outcome: Operationally robust collaboration flow.

### C1. Resend Invite in Team Settings
- Add "Resend Invite" action for pending invites.
- Add send cooldown/debounce guard.

Acceptance Criteria
- Admin can resend from UI.
- Duplicate rapid clicks do not spam sends.

### C2. Invite error handling improvements
- Explicit user-facing handling for expired/invalid/stale invites.
- Show recovery guidance ("ask admin to resend").

Acceptance Criteria
- Error states are clear and actionable.
- No silent failures in invite acceptance path.

### C3. Email notifications for approval lifecycle
Trigger emails for:
- post submitted for approval,
- post approved,
- post rejected.

Acceptance Criteria
- Mail payload created for each event.
- Notification failure does not block core post action.

### C4. Notification preferences (minimal)
- Workspace-level toggle for approval-related emails.

Acceptance Criteria
- Admin can enable/disable.
- Toggle state is respected by event handlers.

---

## Strict Execution Order
1. Phase 1 (A1–A4)
2. Phase 2 (B1–B5)
3. Phase 3 (C1–C4)

Do not start Phase 2 before Phase 1 role guardrails are complete.

---

## Definition of Done (All Phases)
- Role-safe UI + service-level enforcement.
- User-friendly error states (not just console errors).
- Tests for happy path + at least one failure path.
- No regressions in posts, calendar, CSV import.
- Production build passes.

---

## Suggested Sprint Slice
- Sprint 1: A1, A2, A3
- Sprint 2: A4, B1, B2
- Sprint 3: B3, B4, B5
- Sprint 4: C1, C2, C3, C4
