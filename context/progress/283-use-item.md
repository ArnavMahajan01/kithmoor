# 283 — Use Item on Target

Implemented 2026-10-23 after the author authorized choosing the approach.

The existing modal offers Yourself, the highlighted object, or the named current location. Selecting a location omits targetId, so using the bucket at the river uses the existing water rule. Item ownership and highlighted-object reach are rechecked before sending. Cancel returns to the satchel.

The feed displays player used-event result text and narration events, plus the existing rejection toasts. Player use remains rule-driven, with no new model-referee path.

Verification: five additional integration tests cover river bucket use (wet becomes true), food on self, rope on a highlighted object, cancel/stale targeting and unsupported-use refusal. All 11 inventory tests pass. A scripted browser fixture confirmed wet=true after selecting the river. Desktop and narrow screenshots were inspected. [Full verification](21-inventory-verification.md).
