# FableBox Android Shell (`android-tv-shell`) — Android 15+ & Google TV

This native Kotlin shell wraps **FableBox** (`/tv`) in a full-screen WebView bridged to **AndroidX Media3 ExoPlayer** for ad-free, recommendation-free playback across **Android 15+ (API 35+) phones, tablets, and Google TV / Android TV boxes** (`minSdk = 24`).

### Features
- **Universal Launcher**: Supports both standard Android app drawers (`LAUNCHER`) and Google TV (`LEANBACK_LAUNCHER`) with custom app icon and 320×180 TV banner.
- **Android 15+ Ready**: Predictive Back (`OnBackPressedDispatcher`), edge-to-edge display-cutout insets, portrait/landscape support on phones/tablets, and 16 KB page-size safe pure Kotlin/AndroidX dependencies.
- **Media3 ExoPlayer (1080p HD)**: Supports `MergingMediaSource` for 1080p video+audio streams, MP4, and HLS. Automatically exits back to the whitelist home when playback ends and reports actual watched seconds back to the screen-time guard.
- **In-App Server Setup**:
  - **Emulators**: Automatically defaults to `http://10.0.2.2:3000/tv`.
  - **TV Remote**: Press `MENU` (or select **Server Settings** when offline) to enter your Mac/server LAN IP.
  - **Phone / Tablet**: Long-press the discreet top-right gear button (short taps show a toast so toddlers don't open settings accidentally).

---

## Build Debug APK (CLI or Android Studio)

```bash
cd android-tv-shell
./gradlew assembleDebug
```

Output APK: `app/build/outputs/apk/debug/app-debug.apk`.

---

## Sideload via ADB

```bash
# To a Google TV / Android TV box over Wi-Fi
adb connect <Google_TV_IP>:5555
adb install -r app/build/outputs/apk/debug/app-debug.apk
```
