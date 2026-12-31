# Design system

The app uses the same colour tokens as the Donanex website, so the two read as
one product. The values live in [`src/theme/index.ts`](../../src/theme/index.ts);
token names are Turkish (`marka` brand, `murekkep` ink, `yesil` green,
`kirmizi` red).

## Colour

| Token | Value | Used for |
|---|---|---|
| `marka600` | `#0071e3` | Primary buttons, links, active tab |
| `marka700` | `#0066cc` | Selected variant text |
| `marka50` | `#eef6ff` | Selected variant background |
| `murekkep900` | `#1d1d1f` | Titles and body text |
| `murekkep500` | `#6e6e73` | Secondary text |
| `murekkep50` | `#f5f5f7` | Screen background |
| `yesil` | `#047857` | Success |
| `kirmizi` | `#b91c1c` | Errors, destructive actions, sold out |
| `gece` | `#111113` | Dark surfaces |

Contrast ratios are in [accessibility](../quality/accessibility.md). There is no
dark theme.

`newYearColors` is used only by the New Year decorations, never by regular
screens.

## Spacing, shape, depth

| Scale | Values |
|---|---|
| `spacing` | xs 4, s 8, m 12, l 16, xl 24, xxl 32 |
| `radius` | s 10, m 14, l 20, xl 28, full 999 |
| `shadow` | black at 5 %, radius 8, offset 0/2, elevation 2 |

## Components

Shared building blocks are in `src/components/`:

| Component | File | Notes |
|---|---|---|
| `Button` | `ui.tsx` | Primary, secondary, ghost, danger; busy and disabled states |
| `Card`, `Notice`, `Field` | `ui.tsx` | Fields carry their label for screen readers |
| `EmptyState`, `Loading`, `LoadError` | `ui.tsx` | Every list has all three |
| Toast | `toast.tsx` | Also announced on iOS |
| `CopyableValue` | `copyable-value.tsx` | Order number and tracking code |
| New Year decorations | `../features/new-year/decorations.tsx` | Drawn only while the panel setting is on |
| Scroll reveal | `reveal.tsx` | Respects "reduce motion" |
