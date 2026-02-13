# Social Media Tracker - Product Description (Current State)

## 1) What the app is

Social Media Tracker is a collaborative content planning and operations platform for teams that manage social media across one or multiple brands/clients. It combines calendar planning, post workflow control, team permissions, workspace isolation, and operational notifications in a single web app.

The product is designed for:
- In-house marketing teams
- Small agencies and boutique studios
- Multi-brand groups that need clear ownership and approval flows

---

## 2) Core problem it solves

Most teams struggle with fragmented planning across spreadsheets, chats, email threads, and disconnected publishing tools. This creates:
- unclear ownership of content tasks
- delayed approvals
- missed posts and scheduling errors
- poor visibility for managers and clients

Social Media Tracker centralizes the workflow so teams can plan, review, and track posts with clear status and role-based accountability.

---

## 3) Product model (multi-workspace)

The app uses a workspace model (one workspace per brand/client context), with optional multi-workspace management for power users.

### Workspace capabilities
- Create workspaces (super admin flow)
- Define workspace name, custom slug, logo, timezone
- Switch between workspaces
- Isolate data per workspace (posts, members, brands, invites, settings)
- Permanently delete a workspace (full recursive cleanup)

### Default timezone behavior
- New workspaces default to `Europe/Lisbon`
- User can change timezone at creation

---

## 4) Roles and permissions

### Platform role
- `super_admin`: can provision and delete workspaces

### Workspace roles
- `admin`: full workspace management (settings, members, invites, content operations)
- `editor`: content operations and collaboration
- `viewer`: read-only access

### Permission highlights
- Viewer cannot create/edit/delete posts
- Viewer can view dashboard, calendar, post details, and comments thread
- Admin-only settings and import routes are protected

---

## 5) Content planning and operations

### Calendar + posts
- Month calendar view with compact day cells
- Click-through post visibility by date
- Post creation/editing with rich form fields

### Post data model (operational)
- Post ID, month, platform, format, brand, title, copy
- Scheduling and publishing metadata
- Error tracking field
- Change notes for internal review

### Status workflow
Supported statuses:
- `draft`
- `ready`
- `pending_approval`
- `approved`
- `rejected`
- `scheduled`
- `posted`
- `error`

Workflow enforcement includes:
- role-based transition validation
- rejection requires change notes
- shortcut approval actions in post detail (`Send for Approval`, `Approve`, `Reject`)

---

## 6) Collaboration and review

### Feedback thread per post
- Real-time comment thread in post detail
- Admin/editor can write comments
- All workspace members can read comments

### Approval support
- Dedicated approval action buttons in post detail
- Transition safety checks to prevent invalid status jumps
- Audit log entries for status transitions

---

## 7) Notifications and email operations

The app integrates with a mail queue pattern for operational notifications.

Current email triggers include:
- Workspace invite sent
- Post created with change notes
- Post change notes updated
- Status changed to:
  - `pending_approval`
  - `approved`
  - `rejected`
  - `posted`
  - `error`

### Recipient logic
- Admin/editor audiences plus relevant creator context
- Single-member workspace fallback to avoid silent non-delivery

### Notification controls
- Workspace-level notification preferences in Settings
- Admin can toggle each email event type on/off

---

## 8) Team and invite management

### Team management
- Invite members with role selection (`editor`/`viewer`)
- Update existing member role (`admin`/`editor`/`viewer`)
- Remove members with lockout protections

### Invite lifecycle
- Workspace-scoped invites
- Resend invite
- Revoke invite
- Invite expiry metadata and clearer expired/invalid handling

---

## 9) CSV import for scale

CSV import is built for fast bulk onboarding of posts.

Capabilities:
- clear pre-upload guidance
- downloadable template
- strict preflight validation
- workspace-aware brand resolution by brand name
- parser support for key field normalization and status mapping

This helps teams migrate from spreadsheets without manual one-by-one entry.

---

## 10) UX and accessibility improvements already implemented

- Calendar cells and post chips optimized for denser planning view
- Dark/light contrast improvements on controls
- Branded in-app confirmation dialogs (instead of browser popups)
- Form-level and field-level validation/error guidance in workspace creation

---

## 11) Security and tenancy foundations

- Workspace data isolation in Firestore structure
- Role-based read/write restrictions
- Backend-only workspace provisioning/deletion via callable functions
- Super-admin claim checks for sensitive provisioning actions

---

## 12) Positioning summary (for marketing use)

Social Media Tracker helps teams move from ad-hoc content coordination to a structured, collaborative publishing operation.

It is best positioned as:
- "A multi-workspace social planning and approval system for agencies and multi-brand teams"
- "One place to plan content, manage approvals, and keep every stakeholder aligned"

---

## 13) Suggested campaign pillars

1. **Clarity over chaos**
   - Replace spreadsheet + chat workflows with a single operational system.

2. **Faster approvals**
   - Built-in review statuses, reject reasons, and feedback thread.

3. **Multi-client control**
   - Workspaces, role permissions, invites, and switching for agency operations.

4. **Operational confidence**
   - Email alerts, audit trails, import tools, and safe permissions.

---

## 14) Current maturity note

This document reflects the product as implemented today. It is intended to be updated as new features are released.
