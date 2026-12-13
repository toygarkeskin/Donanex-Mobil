## What and why

## Related issue

## How it was tested

## What was not done or not verified

## Checklist

- [ ] `npx tsc --noEmit` and `npx expo lint` pass
- [ ] `npm test -- --ci` passes; behaviour changes have a test
- [ ] `npx expo-doctor` passes
- [ ] `node scripts/check-docs.mjs` passes; documents match the change
- [ ] Changed screens were tried in Expo Go, a development build or the web preview
- [ ] No password, token, key, `.env` file or real personal data is included
