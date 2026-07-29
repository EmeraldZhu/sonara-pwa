# Decisions and known gaps

Short-lived log of judgment calls made during implementation that are worth a
second look later — not a full design-decision record, just the things that
were flagged rather than silently shipped.

## Phase 1: backup is push-once, not continuously synced

**Decision:** Onboarding's new backup step (see [`ROADMAP.md`](ROADMAP.md)
Phase 1) pushes one encrypted snapshot to the backup relay at the moment
setup finishes, via [`pushBackup`](../app/src/lib/backup.ts). There is no
periodic or on-write auto-sync afterward — protecting *ongoing* changes still
requires the user to manually revisit "Encrypted cloud backup" in Settings.

**Why left this way:** Building real auto-sync (a debounce/interval trigger,
retry/backoff, conflict handling for concurrent devices) is new client
behavior beyond the literal Phase 1 checklist, which only asks to default
backup on and prompt for a recovery code during onboarding. Phase 1 is
explicitly scoped as needing "no new infrastructure."

**Checked against the rest of the roadmap:** grepped Phases 2–5 for
`backup`/`sync` — nothing there covers this either. Phase 2 only reuses the
reminders Worker for push notifications; Phase 2's "Deliberately excluded"
note about the iOS Shortcut sync path is about *health data* import sync, not
backup. So this gap is not scheduled to close anywhere in the current
roadmap.

**Follow-up if picked up:** a lightweight version could piggyback on existing
lifecycle hooks (the `visibilitychange`/`pagehide` handler added in this same
phase, or a periodic timer while the tab is foregrounded) to call `pushBackup`
opportunistically, best-effort, without introducing new server-side
infrastructure. Not done here — flagging only.
