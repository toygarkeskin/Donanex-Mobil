# After the sale

**Implemented**; the rules that decide what can be returned or claimed and the
order, return, warranty and support screens have automated tests. None has been
tried on a device.

| Capability | Notes |
|---|---|
| Orders | History and detail; packages not yet shipped can be cancelled |
| Returns | Only for delivered quantities still returnable |
| Warranty | Claims within the warranty period |
| Notifications | In-app list and preferences; no push |
| Support | Tickets with attachments, size limited |
| Store application | Apply to open a store |

Code: `src/features/orders/`, `src/features/support/`,
`src/features/account/`.
