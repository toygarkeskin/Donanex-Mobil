# Deep link security

The app registers the `donanexmobil://` scheme. Expo Router makes every screen
under `src/app/` reachable through it. Custom schemes are not verified: another
app can register the same one.

| Topic | State |
|---|---|
| OAuth redirect | `donanexmobil://giris` is never handed to the operating system; the code is read from a network response |
| Actions from parameters | Opening a link alone places, cancels or deletes nothing and does not change the server; each needs a tap |
| Server address | The `sunucu` screen does not take the address from a link |
| Protected screens | Redirect to sign-in without a session; authorization is checked by the server |
| Links in notifications and banners | Only known relative website paths and product filters are mapped to screens (`webPathToRoute`, tested) |

Universal Links and Android App Links are not configured; they need a domain.
