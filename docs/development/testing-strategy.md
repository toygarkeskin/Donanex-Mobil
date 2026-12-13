# Testing strategy

Jest with the `jest-expo` preset. Tests use mocked network, storage and device
modules: no real payment, e-mail or customer data.

| Level | Folder | Covers |
|---|---|---|
| Unit | `__tests__/unit/` | Pure rules and thin wrappers around device modules: addresses, token storage and refresh, PKCE response checks, formatting, return and warranty eligibility, attachment limits, export clean-up, server switching |
| Integration | `__tests__/integration/` | The HTTP client, the cart provider, the paginated list hook and the checkout, payment, product, recovery-code and account settings screens, rendered with `test-renderer` through `__tests__/support/render.ts` |
| Native build | GitHub Actions | Both platforms compile |

## Run

```bash
npm test
npm test -- --ci
```

## Rules

- A behaviour change comes with a test.
- Tests are not deleted or weakened to make a change pass.
- Mock at the module boundary (`@/lib/api`, `@/lib/storage`, Expo modules).
- `@testing-library/react-native` is deliberately not installed: `expo-router`
  lists it as an optional peer, so npm would record the Jest tree as a runtime
  dependency and dependency review would flag it.

## Not covered

Sign-up, catalogue listing, order history and support screens have no test,
sign-in is tested only with a recovery code, and there is no end-to-end test on a device or simulator. See the [roadmap](../roadmap.md).
