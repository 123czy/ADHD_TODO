/**
 * @file README.md
 * @input None
 * @output Documentation for @acme/logging package
 * @pos Utility / Logging Facade
 * @invariant Package provides logging primitives only.
 */
# @acme/logging

## Responsibility

- Provide shared logging utilities and focused facades for domain events.
- Expose a Focus Protocol logging facade for CTDP/RSIP workflows, including animation, confirmation, and stats events.

## Boundaries

- Does not import app code or UI code.
- Does not own persistence or analytics pipelines; it only emits logs.

## Usage

```ts
import { createFocusProtocolLogger } from "@acme/logging";

const focusLogger = createFocusProtocolLogger({ name: "server.focus" });

focusLogger.ctdpFocusStarted({
  actorAddress: "0x123",
  occurredAt: new Date().toISOString(),
  focusSessionId: "focus_1",
});
```

```ts
import {
  FocusProtocolEvent,
  LoggerFactory,
  logFocusProtocolEvent,
} from "@acme/logging";

const logger = LoggerFactory.getLogger("server.focus");

logFocusProtocolEvent(logger, FocusProtocolEvent.RsipNodeAdded, {
  actorAddress: "0x123",
  occurredAt: new Date().toISOString(),
  nodeId: "node_1",
});
```
