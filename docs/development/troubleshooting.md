# Troubleshooting

## Metro fails with `EINVAL readlink` or installs hang inside OneDrive

OneDrive can leave `node_modules` unreadable for Metro and makes installation very
slow. Clone the repository outside OneDrive. Alternatively keep `node_modules`
elsewhere and link it (PowerShell, in the project folder, with no existing
`node_modules`):

```powershell
mkdir "$env:LOCALAPPDATA\DonanexMobil\node_modules"
```

```powershell
cmd /c mklink /J node_modules "$env:LOCALAPPDATA\DonanexMobil\node_modules"
```

## Port 8081 is already in use

```bash
npx expo start --port 8099
```

## PowerShell says running scripts is disabled

Use `npx.cmd` and `npm.cmd`.

## The app says the server cannot be reached

Check that the backend answers `http://<computer>:8090/api/health`, that the phone
is on the same network, and the address on **Hesabım → Sunucu adresi**.

## Expo Go cannot load a new native library

Expo Go only contains its bundled modules. After adding another native library,
use a development build (`npx expo run:android` or `run:ios`, or an EAS
development profile).
