# After the sale

**Implemented**; the rules that decide what can be returned or claimed are
tested, the screens are not.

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
