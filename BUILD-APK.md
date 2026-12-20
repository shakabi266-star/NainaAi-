# Build the Android APK

## Automatic build (recommended on phone)
1. Open the repository on GitHub.
2. Tap **Actions**.
3. Select **Android APK Build**.
4. Tap **Run workflow**, then confirm **Run workflow**.
5. Open the newest run and wait for all steps to turn green.
6. Under **Artifacts**, download `naina-ai-video-lab-debug-apk`.
7. Extract the ZIP to get `app-debug.apk`.

A push to the default branch that changes app files also starts a build.

## Local commands
Requires Node.js 22, Java 21, Android SDK and platform tools:
```bash
npm install
npm run build:web
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

APK output:
`android/app/build/outputs/apk/debug/app-debug.apk`

This is a debug/testing APK, not a signed Play Store release. The app currently wraps the existing prototype; backend and real video generation are not connected yet.
