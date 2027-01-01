# Cart and checkout

**Ships**, with simulated payment. Checkout and the payment screen have automated
tests; neither has been tried on a physical device.

- A guest has a cart too. Signing in merges it into the account.
- The server computes discounts and totals. The app sends the total it showed; a
  changed price has to be confirmed again.
- Each order carries an idempotency key, so a retry does not create a second one.
- After payment the app asks the server for the result and never assumes success.
- A guest gets a tracking code, shown once, to follow the order.
- A signed-in customer can spend loyalty points after the coupon. The limit comes from
  `/me/loyalty` and the server checks it again. Points are not offered while card
  payment is on, because the server refuses them then.

Not built: an offline cart. Code:
`src/features/cart/`, `src/features/orders/`, `src/app/odeme/`.
