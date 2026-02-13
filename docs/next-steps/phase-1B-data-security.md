# Phase 1B - Data and Security Design (Implemented)

## Objective
Prepare the data contract and security boundary for true multi-workspace provisioning, without allowing unsafe client-side workspace creation.

## What Was Implemented

### 1) Workspace data contract updates
- Updated `Client` model in `web/src/types/index.ts` with provisioning metadata:
  - `createdBy?: string`
  - `ownerUid?: string`
- Added provisioning contract types:
  - `CreateWorkspaceInput`
  - `CreateWorkspaceResult`

### 2) Secure provisioning boundary (frontend contract)
- Added `web/src/services/workspaces.ts` with:
  - `validateWorkspaceInput(input)`
  - `createWorkspace(input)` callable wrapper
- This intentionally calls backend function `createWorkspace` (to be built in Phase 1C), instead of writing directly to `clients` from UI.

### 3) Firestore security documentation in rules
- Updated `firestore.rules` with:
  - `isSuperAdmin()` helper (custom claim based)
  - explicit comment that `clients` create/delete is blocked from client apps
  - note that provisioning must happen through trusted backend (Admin SDK / Callable)

## Security Decisions Locked in Phase 1B
- Workspace provisioning is **backend-only**.
- Workspace admins do **not** create new workspaces.
- `super_admin` is a platform-level role (custom auth claim), separate from workspace `admin/editor/viewer` roles.

## Next Phase Dependencies (1C)
Phase 1C should implement callable `createWorkspace` to:
1. Verify `super_admin` claim.
2. Create `clients/{workspaceId}` with metadata (`name`, `logo`, `status`, `createdAt`, `createdBy`, `ownerUid`, `memberIds`).
3. Create first member doc at `clients/{workspaceId}/members/{ownerUid}` with `admin` role.
4. Return `{ workspaceId }`.

## Acceptance Snapshot
- No client-side direct create/delete of `clients`.
- Contract for backend provisioning is in place.
- Data model supports workspace ownership/audit metadata.
