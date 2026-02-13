# Phase 2 - Email Policy v1 (Implemented)

## Implemented Triggers

### 1) New post with change notes
- Trigger: post creation where `changeNotes` is non-empty.
- Recipients: workspace `admin` and `editor` members (excluding the author).
- Purpose: notify reviewers that a new post requires attention.

### 2) Status transition alerts
- Trigger: post status change to one of:
  - `pending_approval`
  - `approved`
  - `rejected`
  - `error`
- Recipients: workspace `admin` and `editor` members (excluding actor), plus the original post creator.
- Purpose: notify decision points/blockers without spamming for every minor update.

## Not Included (by design)
- No email on every copy/title edit.
- No email on draft/ready/scheduled/posted transitions by default.

## Files
- `web/src/services/posts.ts`
  - notification recipient resolution from workspace members
  - mail queue writes to `mail` collection
  - trigger hooks in `createPost` and `updatePost`

## Notes
- Email failures are non-blocking (post operations continue).
- Uses existing mail extension pipeline (`mail` collection).
