# Phase 2 - Approval Workflow (Chunk 2)

## Implemented

### 1) Role-based status transition engine
- Added `web/src/permissions/postTransitions.ts`
- Enforces:
  - only admin/editor can change status
  - `approved` and `rejected` only from `pending_approval`
  - `rejected` requires `changeNotes`

### 2) Service-level transition enforcement + audit trail
- Updated `web/src/services/posts.ts`
- `updatePost` now validates transitions against current member role before writing.
- Writes audit log entries to `clients/{clientId}/auditLogs` for status transitions.

### 3) Feedback thread on post detail
- Updated `web/src/components/posts/PostDetailDrawer.tsx`
- Added real-time comments thread from `posts/{postId}/comments`.
- Admin/editor can add comments; viewers can read only.

### 4) Status model/UI updates
- Added statuses in `web/src/types/index.ts`:
  - `pending_approval`, `approved`, `rejected`
- Updated status options/filters and CSV mappings.
- Dashboard includes `Pending Approval` metric.

### 5) Firestore security updates
- Updated `firestore.rules`
  - `posts/{postId}/comments`: read for members, write for admin/editor
  - `auditLogs`: read for admin, create for admin/editor

## Notes
- Email policy v1 from previous step remains active.
- Approval actions are currently transition-based through status updates and validation rules.
