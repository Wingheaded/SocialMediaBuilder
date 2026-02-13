# Phase 1D - Workspaces UI (Implemented)

## Objective
Provide a super-admin UI to list, create, and select workspaces while keeping tenant provisioning secure.

## What was implemented

### Workspaces Hub page
- Route: `/workspaces`
- Component: `web/src/components/workspaces/WorkspacesHub.tsx`
- Styles: `web/src/components/workspaces/WorkspacesHub.css`

Capabilities:
- List all workspaces (for super admins)
- Create workspace via callable backend (`createWorkspace`)
- Switch to an accessible workspace (`Open Workspace`)

### Workspace selection wiring
- `WorkspaceContext` now exposes:
  - `selectWorkspace(clientId)`
  - `switchWorkspace()` (existing)
- App provider now passes `onSelectWorkspace`.

### Super admin detection
- UI now supports claim-based super admin:
  - `user.isSuperAdmin` read from ID token claims in `AuthContext`
- ACL combines claim and env fallback (`VITE_SUPER_ADMIN_EMAILS`).

### Security compatibility
- Firestore rules now allow super admins to `get/list` `clients`.
- Workspace opening is only enabled for workspaces where the current user is a member.

## Notes
- If a workspace is created with a different `ownerEmail`, current super admin may not be a member there.
- UI marks those workspaces as `No Access` for switching.
