# Accessibility

Based on code review and calculated contrast ratios. **No test with VoiceOver or
TalkBack was done**, and no WCAG conformance is claimed.

## In place

- Roles on buttons and links; labels on icon-only buttons.
- Labels and hints on form fields.
- Error notices marked as alerts; toasts are also announced on iOS.
- The home slider and reveal animations respect "reduce motion".
- New Year decorations are hidden from screen readers and never catch touches.
  With "reduce motion" there is no snow and the lights stay still; everyone else
  can stop the movement from the greeting.

## Contrast (`src/theme/index.ts`)

| Text / background | Ratio |
|---|---|
| `murekkep900` on white | 16.8 |
| `murekkep500` on white | 5.1 |
| `murekkep500` on `murekkep50` | 4.7 |
| `marka600` on white | 4.7 |
| `murekkep400` on white | 3.6 (icons and placeholders only) |

## Open

- Screen reader pass over sign-in, cart and checkout.
- Large text sizes; fixed-height chips are at risk.
- Category and sort chips are 34 points high (44 recommended).
