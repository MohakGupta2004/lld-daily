<p align="center"><img src="docs/logo.png" width="120" alt="LLD Daily logo"></p>

# LLD Daily

A strict, offline study tracker for low-level design. It decides what you study next, reminds you every day, and makes it hard to skip.

- **Desktop app** (`desktop/`): the full system. Daily commitment with a timer, study debt, voice teach-back, spaced revision reminders, streaks, progress, and a practice runner that tests your C++, Java or TypeScript code on your own machine.
- **Mobile app** (`mobile/`): a light companion. Check topics off, see your progress and streak, and get one reminder a day.

Everything is stored on your device. There is no backend, no account and no database to pay for.

## Download

Get the latest build from the [Releases page](../../releases/latest).

| File | For |
| --- | --- |
| `LLD-Daily-android.apk` | Android phones. Allow "install unknown apps" for your browser or files app. |
| `LLD-Daily-*-mac-arm64.dmg` / `*-mac-x64.dmg` | Mac (Apple silicon / Intel). The app is not code signed, so right-click and choose Open the first time. |
| `LLD-Daily-*-win-x64.exe` | Windows. Choose "More info" then "Run anyway" if SmartScreen warns. |
| `LLD-Daily-*-linux-x86_64.AppImage` | Linux. Run `chmod +x` on the file first. |

The practice runner needs `g++`, `javac` (JDK) and `node` installed on the computer that runs the desktop app.

## Develop

```bash
# desktop
cd desktop && npm install && npm run desktop

# mobile
cd mobile && npm install && npx expo start
```

## Release

Push a tag and GitHub Actions builds the APK and the desktop installers and attaches them to a release.

```bash
git tag v1.0.0 && git push origin v1.0.0
```
