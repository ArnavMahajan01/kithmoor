# 268 — Tabs Component

- Spec: [268-tabs-component.md](../feature-specs/19-ui-foundation/268-tabs-component.md)
- Status: ✅ Done
- Date: 2026-10-22
- Branch: `feature/19-ui-foundation`

## What was done

`tabs.tsx`: ARIA tablist, tab and tabpanel roles, a roving tab index, arrow keys (wrapping), Home and End (the rule is the plain function `tabTarget`), drawn with `frame-tab` (ink or parchment); the active tab slides over the panel's top trim so the two join. No routing: the host keeps the value.

## Verified

- ✅ Keyboard works: tests for the roles, one tab in the tab order, arrows with wrapping, Home/End and click.
- ✅ `npm run typecheck`, `npm run lint` and `npm run build` pass.
