# Progressive Blur Nav

A minimal bare React Native template (React Native 0.78.3, React 19.0.0, New Architecture enabled) running the attached `ProgressiveBlurNav.js` demo on Android and iOS.

- `src/ProgressiveBlurNav.js` — the attached component. Exports `ProgressiveBlur`, `FloatingNav` and the default demo screen.
- `App.js` — renders the demo screen.
- Native dependencies (unchanged from the attached file): `@react-native-community/blur` 4.4.1 and `@react-native-masked-view/masked-view` 0.3.2.
- NDK: `android/build.gradle` uses the installed NDK 27.2.12479018 instead of the template's 27.1.12297006 (same r27 line); Gradle and AGP are the stock 0.78.3 template versions.

## Blur implementation

- **iOS** keeps the original stacked gradient-mask layers (6 increasing blur strengths, smooth alpha ramp).
- **Android** uses a single `BlurView` behind one alpha-gradient `MaskedView`: the mask is transparent at the top of the blur zone (background fully visible) and ramps smoothly to full blur at the bottom. Stacking several gradient-masked `BlurView` layers rendered the lower layers as a dark wash on Android 17 / RN 0.78, so Android crossfades one masked blur over the sharp content instead. It uses only the original two packages; `steps` is unused on Android when `useMask` is true. `useMask={false}` still selects the original hard-band fallback.

### Performance

- Android draws **one** hardware-accelerated blur layer instead of six, has no JS animation loop, and renders **0 frames while idle** (verified over 4 s with `dumpsys gfxinfo`).
- On the Android emulator, a pair of swipe gestures rendered 89 frames at p50 21 ms / p90 26 ms with no skipped-frame warnings in logcat while the host was still busy; frame cost will vary with emulator/host load.
- No packages were added beyond the two already used by `ProgressiveBlurNav.js`.

## Xcode 27 / iOS 27 compatibility

- `ios/Podfile` builds only the `fmt` pod as C++17 (RN 0.78 bundles fmt 11.0.2, whose `consteval` path fails under Xcode 27 Clang; fmt disables that path before C++20).
- `ios/ProgressiveBlurNav/AppDelegate.swift` and `Info.plist` adopt the UIScene lifecycle required by apps built with the iOS 27 SDK.
- `npm run ios` uses `scripts/run-ios-sim.sh` (simulator boot + `xcodebuild` + `simctl install/launch`) because the RN 0.78 CLI tries to open `Simulator.app` at a path Xcode 27 no longer ships. It defaults to an `iPhone 18 Pro` simulator; set `IOS_SIMULATOR` to choose another available device.

## Run

```sh
npm install
npm start                 # terminal 1: Metro

# terminal 2 (Android emulator/device already running)
npm run android

# or iOS simulator (run once first if Pods are missing: cd ios && pod install)
npm run ios
```

To build Android only for the connected device's CPU architecture (faster first build):

```sh
npm run android -- --active-arch-only
```

## Checks

```sh
npm test
npm run lint
```

Jest covers tab switching, the iOS layered path (6 masked layers), and the Android single-masked-blur path (1 masked layer).

## Verified on

- Android 17 emulator (API 37, arm64), React Native 0.78.3: app launches, scrolls, blur renders smoothly, tabs switch, no crash.
- iOS 27.3 simulator (iPhone 18 Pro), React Native 0.78.3: build succeeds, app launches without crashing, layered blur renders at the bottom. iOS interaction (tab tapping/scrolling) is covered by the JS/Jest tests; the headless simulator has no touch injection here.

Screenshots from both simulators are in `screenshots/`.
