# Phase 1E - Invite UX and Reliability (Implemented)

## Objective
Make invitations clearer per workspace and improve user guidance when invite access is unavailable.

## Implemented Changes

### 1) Workspace-aware invite emails
- File: `web/src/services/invites.ts`
- `createInvite(...)` now accepts `workspaceName`.
- Email subject/body now includes workspace name so recipients know exactly where they are invited.

### 2) Team Settings invite context
- File: `web/src/components/settings/TeamSettings.tsx`
- Invite section now displays: `Invites from workspace: <workspace name>`.
- Invite sender now passes the current workspace name into `createInvite(...)`.

### 3) Better no-workspace messaging for invite recipients
- File: `web/src/components/auth/ClientSelector.tsx`
- When user has no workspaces, the screen now:
  - lists pending invite workspace names (if any)
  - shows a clearer recovery message when no active invite exists:
    - invite may be revoked/expired
    - ask admin to resend
- Style updates in `web/src/components/auth/ClientSelector.css`.

## Outcome
- Invite emails and UI are now explicitly workspace-scoped.
- Users without workspace access get clearer next steps instead of ambiguous dead ends.
