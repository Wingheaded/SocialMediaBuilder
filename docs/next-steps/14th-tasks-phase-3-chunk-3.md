# 14th Tasks - Phase 3 Chunk 3 (Notification Delivery Polish)

## Scope
Complete and verify Phase 3 Chunk 3 in strict order:
1. Notification delivery polish
2. Final QA gate
3. Release readiness

This list is intentionally strict so work can resume tomorrow without re-planning.

---

## Execution Rules
- Do not start Ticket 2 before Ticket 1 acceptance criteria pass.
- Do not start Final QA tickets before all implementation tickets pass.
- Every ticket must produce evidence (PR note, screenshot, log, or test output).
- Any failed acceptance criterion blocks the next ticket.

---

## Ticket List (Strict Order)

### T1 - Harden anti-spam/dedup for repeated event emails
Goal: Prevent noisy duplicate sends for repeated events (especially rapid edits/status flips).

Tasks:
- Review all notification emitters in `web/src/services/posts.ts`.
- Confirm existing cooldown behavior for change-notes updates is stable.
- Extend dedup strategy for status events (idempotency window and/or deterministic dedup key per event type).
- Ensure dedup does not suppress legitimate state transitions.

Acceptance criteria:
- Repeating the same non-critical event rapidly does not enqueue duplicate mail entries.
- Legitimate distinct events still enqueue correctly.
- Notification failure never blocks post update/create.
- QA script or test cases exist for dedup edge cases.

Evidence required:
- Code diff references.
- Local test or script output proving duplicate suppression.

---

### T2 - Finalize critical-only mode behavior
Goal: Ensure critical-only mode is explicit, predictable, and enforced at sender level.

Tasks:
- Verify `criticalOnly` toggle behavior in Settings UI.
- Verify sender logic only allows: `postRejected`, `postError`, `postPosted`.
- Confirm non-critical events are suppressed even when their individual toggles are ON.
- Confirm critical events still respect explicit OFF override if configured.

Acceptance criteria:
- With `criticalOnly = true`, pending approval + approved + change-notes events never send.
- Rejected/error/posted events send (unless individually disabled).
- Settings screen communicates the behavior clearly and disables non-critical toggles while active.

Evidence required:
- Screenshot of settings state.
- Script/test output validating each event key.

---

### T3 - (Optional) Start daily digest mode for non-critical events
Goal: Introduce digest pipeline for non-critical events without breaking immediate critical alerts.

Tasks:
- Add digest preference flag(s) to workspace notification settings.
- Queue non-critical events into digest store instead of immediate mail when digest mode is ON.
- Implement digest assembler (daily schedule or manual trigger for now).
- Keep critical events immediate regardless of digest mode.

Acceptance criteria (optional, only if implemented now):
- Non-critical events are batched, not sent immediately.
- One digest email includes all accumulated non-critical events for the period.
- Critical events continue immediate delivery.
- Safe fallback to current immediate mode if digest task fails.

Evidence required:
- Data model notes and code diff.
- Example digest payload output.

---

### T4 - Full role matrix QA gate
Goal: Validate behavior for `super_admin`, `admin`, `editor`, `viewer` across key actions.

Tasks:
- Execute role matrix checks for workspace access, settings access, post actions, and notifications.
- Confirm viewer read-only and editor/admin write boundaries.
- Confirm super_admin-only workspace provisioning controls.

Acceptance criteria:
- Matrix results documented for all 4 roles.
- No role can execute disallowed action through UI or service path.
- Failures are linked to ticketed fixes before release.

Evidence required:
- Completed matrix table in QA notes.
- Script output (if automated) + manual checks where needed.

---

### T5 - Invite lifecycle QA gate
Goal: Confirm invite flow is operational and resilient.

Tasks:
- Verify send, resend, revoke, and expired invite behavior.
- Verify stale/invalid invite cleanup behavior.
- Verify invite acceptance across root + workspace invite docs.

Acceptance criteria:
- Send/resend/revoke paths succeed and update UI state correctly.
- Expired invites are clearly surfaced and handled.
- Invalid workspace invite does not trap user in pending state.

Evidence required:
- Manual runbook with pass/fail per lifecycle step.
- Firestore state checks for invite document cleanup.

---

### T6 - Workspace notification toggle QA gate
Goal: Prove per-workspace toggles correctly suppress/send emails.

Tasks:
- For each notification key, toggle OFF and trigger event.
- Toggle ON and trigger same event.
- Repeat with `criticalOnly` ON and OFF.

Acceptance criteria:
- OFF always suppresses matching event email.
- ON restores matching event email.
- `criticalOnly` overrides non-critical ON toggles.

Evidence required:
- Event-to-email result matrix.
- Mail queue snapshots or logs per test case.

---

### T7 - Single-member workspace fallback QA gate
Goal: Ensure no silent non-delivery when actor is the only admin/editor.

Tasks:
- Test single-member admin workspace notification events.
- Verify fallback recipient is actor when normal recipient list is empty.
- Verify no fallback when other eligible members exist.

Acceptance criteria:
- Single-member scenario still sends notification (fallback works).
- Multi-member scenario does not duplicate actor unnecessarily.

Evidence required:
- QA script output and recipient list snapshots.

---

### T8 - Release readiness checks
Goal: Confirm app is releasable after Chunk 3.

Tasks:
- Smoke test on mobile + desktop for main pages.
- Regression test: posts, calendar, import, workspaces, settings.
- Confirm no critical console/runtime errors in core flows.

Acceptance criteria:
- Smoke tests pass on both form factors.
- Regression checklist fully green.
- Any known minor issues documented with owner and severity.

Evidence required:
- QA checklist with pass/fail.
- Build/test command outputs.

---

### T9 - Changelog and release notes
Goal: Publish release-ready notes for stakeholders and operators.

Tasks:
- Summarize implemented behavior changes and operational impact.
- Include migration/config notes (if any).
- Include known issues and rollback considerations.

Acceptance criteria:
- Release notes written and reviewed.
- Changelog entry includes Phase 3 Chunk 3 scope and QA sign-off date.

Evidence required:
- Markdown files committed under `docs/`.

---

## Ordered QA Checklist (Run Top to Bottom)

1. Baseline setup
- Confirm latest branch state and environment variables.
- Confirm mail queue mechanism reachable.

2. Notification logic unit/script checks
- Run ACL/notification scripts (or equivalent tests).
- Record output artifacts.

3. Dedup validation
- Trigger repeated same event rapidly.
- Verify one enqueue only within dedup window.

4. Critical-only validation
- Enable critical-only; trigger all event types.
- Verify only rejected/error/posted are sent.

5. Invite lifecycle
- Send -> resend -> revoke -> expired path checks.
- Verify cleanup of stale invalid invites.

6. Per-workspace toggle matrix
- For each key: OFF test, ON test, critical-only override test.

7. Single-member fallback
- Run solo-admin test and confirm fallback recipient.
- Add second admin/editor and confirm fallback is not used.

8. Cross-role matrix
- Run full role table: super_admin/admin/editor/viewer.
- Validate access and action boundaries.

9. Smoke tests (mobile + desktop)
- Main pages: dashboard, posts, calendar, import, workspaces, settings.

10. Regression suite
- Posts flow, calendar flow, CSV import flow, workspace/settings flows.

11. Release artifacts
- Draft changelog and release notes.
- Mark QA gate pass/fail with date and owner.

---

## Sign-off Template

Use this at completion:

- Date:
- Owner:
- Phase 3 Chunk 3 Status: Pass / Fail
- Blocking Issues:
- Approved for Release: Yes / No
