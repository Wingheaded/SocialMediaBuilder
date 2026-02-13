# Phase 1C - Backend Workspace Provisioning (Implemented)

## Objective
Implement secure workspace creation through trusted backend logic (Callable Function), enforced by super admin claims.

## What Was Added

### Firebase Functions scaffold
- `functions/package.json`
- `functions/index.js`
- `firebase.json` now includes:
  - `functions.source = "functions"`

### Callable function
- Function: `createWorkspace`
- Path: `functions/index.js`

### Security enforcement
- Requires authenticated user.
- Requires custom claim `super_admin == true`.
- Rejects unauthorized callers with `permission-denied`.

## Provisioning Behavior
On successful call, function creates:

1. `clients/{workspaceId}` with:
- `name`
- `logo`
- `timezone`
- `status = "active"`
- `memberIds = [ownerUid]`
- `createdAt`, `updatedAt`
- `createdBy` (caller UID)
- `ownerUid`

2. `clients/{workspaceId}/members/{ownerUid}` with:
- `userId`
- `email`
- `displayName`
- `role = "admin"`
- `joinedAt`, `updatedAt`

Returns:
- `{ workspaceId }`

## Owner Resolution
- Default owner is the calling super admin.
- Optional `ownerEmail` is supported.
  - If provided and different from caller, backend resolves user via Firebase Auth.
  - If user does not exist, request fails with `invalid-argument`.

## Frontend contract already in place
- `web/src/services/workspaces.ts` calls callable `createWorkspace`.

## Deployment Notes
1. Install functions dependencies:
   - `cd functions && npm install`
2. Deploy functions:
   - `firebase deploy --only functions`
3. Ensure super admin claim is set for provisioning users:
   - `super_admin: true`

## Next Step (Phase 1D)
- Build the full Workspaces admin UI to list/create/select workspaces using this callable.
