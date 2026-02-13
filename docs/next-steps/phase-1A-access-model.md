# Phase 1A - Access Model (Implemented)

## Objective
Introduce a two-layer permission model:
- Platform-level role for workspace provisioning
- Workspace-level roles for day-to-day workspace operations

## Permission Layers

### Platform Role
- `super_admin`: can provision and manage client workspaces
- `standard`: normal user (no workspace provisioning)

### Workspace Role
- `admin`: manage workspace settings, team, brands, import
- `editor`: manage posts content
- `viewer`: read-only access

## Current Implementation
- New ACL helpers in `web/src/permissions/acl.ts`
  - `getPlatformRole(email)`
  - `canProvisionWorkspaces(platformRole)`
  - existing workspace helpers kept (`canManageWorkspace`, `canWritePosts`)
- Super admin detection uses env variable:
  - `VITE_SUPER_ADMIN_EMAILS=email1@example.com,email2@example.com`
- New super-admin-only route:
  - `/workspaces` -> `WorkspacesHub`
- Sidebar now shows **Workspaces** only for super admins

## Notes
- This is the foundation only (Phase 1A).
- Actual workspace creation backend flow will be built in Phase 1C.
- Invites remain workspace-specific under `clients/{clientId}/invites` with root index `client_invites/{clientId}__{email}`.
