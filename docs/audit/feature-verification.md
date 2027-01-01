# Feature verification

A screen existing does not mean a feature works. **Code**: the client code was
read and its paths exist in the backend (`a853aa1`). **Test**: an automated test
covers it. **Manual**: tried by hand against a local backend. **Device**: tried
on a phone or simulator with a recorded result.

Manual results come from the web preview before this restructure. Device results
are from an iPhone with Expo Go ([details](test-results.md#on-a-device)).

| Feature | Code | Test | Manual (web) | Device |
|---|---|---|---|---|
| OAuth + PKCE sign-in, e-mailed code | yes | partly (state, redirect) | yes | yes (iPhone) |
| Recovery codes | yes | create, refusal, sign-in with a code | no | no |
| Authenticator app (TOTP) | yes | set-up, switching off, sign-in, code by e-mail instead | no | no |
| Token refresh and storage | yes | yes | yes (restore, outage) | no |
| Home, products, search, filters | yes | no | partly | partly (iPhone, products load) |
| Product, variants, reviews, questions | yes | variant choice and quantity only | no | no |
| Stores and brands | yes | store list and search | no | no |
| Guest cart and merge at sign-in | yes | server totals, load failure, re-read after sign-in | yes | no |
| Checkout and simulated payment | yes | total and idempotency key, price change, double submit | yes | no |
| Provider (iyzico) payment page | yes | URL check, result after returning | no | no |
| Orders, cancellation, returns, warranty | yes | eligibility rules, screens | no | no |
| Notifications | yes | link mapping | no | no |
| Support tickets and attachments | yes | attachment rules, new ticket | no | no |
| QR sign-in approval | yes | token parsing | no | no |
| Data export, account deletion | yes | export clean-up, deletion confirmation | no | no |
| Passkeys (list, rename, delete) | yes | no | no | no |
| Server switching | yes | address rules, stored address | partly (rejection) | no |
| Paying with loyalty points | yes | limit, refused points, card payment on | no | no |
| Passkey registration, push notifications | not built | | | |
