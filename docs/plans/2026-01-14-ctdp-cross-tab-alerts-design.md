/**
 * @file 2026-01-14-ctdp-cross-tab-alerts-design.md
 * @input CTDP focus/buffer completion events, Notification API support, user gesture constraints
 * @output Design for cross-tab alerts with notification + audio behavior
 * @pos Docs / Plans
 * @invariant Alerts must be consistent across open tabs without user data loss
 */
# CTDP Cross-Tab Alerts Design

## Goal
Ensure buffer timeout and focus completion alerts reach any open tab, with a lightweight audio cue that reinforces the notification.

## Architecture
Use a BroadcastChannel scoped to the CTDP experience to fan out event signals across tabs. A small app-shell listener responds to those signals and triggers notification + tone within each tab. The CTDP route remains the authoritative source for emitting events so timing logic stays centralized.

## Components
- CTDP route: emits structured events when buffer expires or a focus session completes.
- App-shell listener: listens on the channel in every tab and triggers UI-independent notifications and audio cues.
- Notification helper: keeps browser notification logic consistent with fallback handling.
- Tone helper: uses Web Audio to play a short, non-intrusive beep.

## Data Flow
When CTDP emits an event, each tab receives it via BroadcastChannel, ignores events originating from itself, and triggers notification + tone. User locale stays intact by reusing existing dictionary strings.

## Error Handling
If BroadcastChannel is unavailable, CTDP still notifies in its own tab (current behavior). Notifications fall back to alert if permissions are denied or unsupported. Audio failures are ignored to avoid blocking UI.

## Testing
Add UI tests to assert CTDP posts broadcast messages for buffer timeout and focus success. Add listener tests that verify notification + tone triggers on receipt while ignoring self-originated messages.
