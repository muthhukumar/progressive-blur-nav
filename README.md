# Progressive Blur Nav

A minimal bare React Native template (React Native 0.78.3, React 19.0.0, New Architecture enabled) running the attached `ProgressiveBlurNav.js` demo.

- `src/ProgressiveBlurNav.js` — the attached component with one platform fix inside `ProgressiveBlur`: on Android it renders a single `BlurView` behind one smooth alpha-gradient `MaskedView`; iOS keeps the original stacked gradient layers.
- `App.js` — renders the demo screen.
- Native dependencies (unchanged): `@react-native-community/blur` 4.4.1 and `@react-native-masked-view/masked-view` 0.3.2.
- NDK: `android/build.gradle` uses the installed NDK 27.2.12479018 instead of the template's 27.1.12297006 (same r27 line); Gradle and AGP are the stock 0.78.3 template versions.

## Android blur fix

On Android 17 with RN 0.78, stacking multiple gradient-masked `BlurView` layers made the lower layers render as a dark wash. The Android branch instead crossfades one masked blur over the sharp content: at the top of the blur zone the mask is transparent (background fully visible), and it ramps smoothly to full blur at the bottom. It uses only the original `BlurView` and `MaskedView` packages; `steps` is unused on Android when `useMask` is true. `useMask={false}` still selects the original hard-band fallback.

## Run on Android

```sh
npm install
npm start                 # terminal 1: Metro
npm run android           # terminal 2: build, install and launch on a running emulator/device
```

To build only for the connected device's CPU architecture (faster first build):

```sh
npm run android -- --active-arch-only
```

## Checks

```sh
npm test
npm run lint
```

Jest covers tab switching, the iOS layered path (6 masked layers), and the Android single-masked-blur path (1 masked layer). iOS was not run on a simulator here because this Mac has no installed iOS simulator runtime or CocoaPods.

Screenshots from the Android emulator are in `screenshots/`.
