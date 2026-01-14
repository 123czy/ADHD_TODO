/**
 * @file 2026-01-14-ctdp-timing-notifications-ac.md
 * @input CTDP timing customization request, notification requirements
 * @output Acceptance criteria for CTDP timing persistence and browser notices
 * @pos Docs / Plans
 * @invariant Criteria remain testable and UI-focused
 */
# CTDP Timing + Notification Acceptance Criteria

- Given a user opens CTDP, When they set custom buffer and focus minutes in the stage panel, Then the new values persist in storage and drive the displayed timing copy.
- Given a user has configured custom buffer minutes, When the buffer starts, Then the timer uses the configured duration instead of the legacy fixed value.
- Given a user has configured custom focus minutes, When focus starts, Then the planned minutes logged/displayed reflect the configured value.
- Given a user completes a focus session successfully, When they submit a success verdict, Then the browser shows a completion notification.
- Given a buffer countdown reaches zero, When the timeout is processed, Then the browser shows a buffer timeout notification.
