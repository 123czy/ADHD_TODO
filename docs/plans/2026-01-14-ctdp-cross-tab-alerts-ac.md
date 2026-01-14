/**
 * @file 2026-01-14-ctdp-cross-tab-alerts-ac.md
 * @input CTDP buffer timeout and focus completion alert requirements
 * @output Acceptance criteria for cross-tab notifications and audio cues
 * @pos Docs / Plans
 * @invariant Criteria remain testable with UI automation
 */
# CTDP Cross-Tab Alerts Acceptance Criteria

- Given a user completes a focus session in one tab, When the success verdict is submitted, Then a cross-tab alert is broadcast for other open tabs to notify.
- Given a buffer window reaches zero in one tab, When the timeout is processed, Then a cross-tab alert is broadcast for other open tabs to notify.
- Given an alert is broadcast, When a different tab is visible, Then it plays an alert tone and shows a browser notification.
- Given an alert is broadcast, When the receiving tab is not visible, Then it shows a browser notification without forcing an audio tone.
- Given the current tab triggered the alert, When it receives its own broadcast, Then it ignores the event and does not double-notify.
