# Workspace Full Deletion (Implemented)

## What this adds
- Super admins can now permanently delete a workspace from the Workspaces Hub.
- Deletion is backend-only and uses callable function `deleteWorkspace`.

## Scope of deletion
When a workspace is deleted, the system removes:
- `clients/{workspaceId}` document
- all nested subcollections via recursive delete (posts, brands, members, invites, settings, etc.)
- root invite index docs in `client_invites` where `clientId == workspaceId`

## Security
- Only authenticated users with custom claim `super_admin: true` can call `deleteWorkspace`.

## Files changed
- `functions/index.js` (new callable `deleteWorkspace`)
- `web/src/services/workspaces.ts` (frontend callable wrapper)
- `web/src/components/workspaces/WorkspacesHub.tsx` (Delete action + confirmation)
- `web/src/components/workspaces/WorkspacesHub.css` (Delete button styling)

## Deployment
- Functions deployed to project `social-tracker-dev`.
- New function: `deleteWorkspace(us-central1)`.
