# Phase 3 - Invites (Chunk 1)

## Implemented

### Resend Invite
- Added `Resend` action in Team Settings pending invites list.
- Reuses invite creation flow and refreshes invite expiry window.

### Invite Expiry Metadata
- Invites now include `expiresAt` (14 days) in both:
  - `clients/{clientId}/invites/{email}`
  - `client_invites/{clientId}__{email}`
- Invite email content now states expiry window.

### Expired/Invalid Invite Handling
- Client selector now distinguishes:
  - active pending invites
  - expired invites
  - no invite found
- `acceptPendingInvitesForUser` now:
  - skips and cleans expired invites
  - cleans invalid invites where target workspace doc no longer exists

## Files
- `web/src/services/invites.ts`
- `web/src/components/settings/TeamSettings.tsx`
- `web/src/components/auth/ClientSelector.tsx`
- `web/src/types/index.ts`
