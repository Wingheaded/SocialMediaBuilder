# Phase 3 - Notification Preferences (Chunk 2)

## Implemented

### Workspace-level email toggles
- Added a Notifications section in Workspace Settings with admin-only toggles for:
  - New post with change notes
  - Updated change notes
  - Pending approval
  - Approved
  - Rejected
  - Posted
  - Error status

Files:
- `web/src/components/settings/SettingsView.tsx`
- `web/src/components/settings/SettingsView.css`

### Service-level enforcement
- Post notification senders now read workspace notification preferences before queuing mail.
- If a toggle is OFF, email is skipped.
- Missing preferences default to ON for backward compatibility.

Files:
- `web/src/services/posts.ts`
- `web/src/types/index.ts`

## Notes
- Preferences are stored in `clients/{clientId}.notificationPreferences`.
- Existing workspaces without this field continue working with default enabled behavior.
