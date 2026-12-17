#!/usr/bin/env bash
# Build, install and launch the app on an iOS simulator without relying on the
# React Native 0.78 CLI's Simulator.app lookup (which fails on Xcode 27).
set -euo pipefail

cd "$(dirname "$0")/.."

SIMULATOR_NAME="${IOS_SIMULATOR:-iPhone 18 Pro}"
BUNDLE_ID="org.reactjs.native.example.ProgressiveBlurNav"
APP_PATH="ios/build/Build/Products/Debug-iphonesimulator/ProgressiveBlurNav.app"

UDID="$(
  xcrun simctl list devices available |
    sed -n "s/^[[:space:]]*${SIMULATOR_NAME} (\([0-9A-Fa-f-]*\)).*/\1/p" |
    head -n 1
)"
if [ -z "$UDID" ]; then
  echo "No available iOS simulator named '$SIMULATOR_NAME' (set IOS_SIMULATOR to override)." >&2
  exit 1
fi

if [ ! -d ios/ProgressiveBlurNav.xcworkspace ]; then
  (cd ios && pod install)
fi

xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b >/dev/null

xcodebuild \
  -workspace ios/ProgressiveBlurNav.xcworkspace \
  -scheme ProgressiveBlurNav \
  -configuration Debug \
  -sdk iphonesimulator \
  -destination "platform=iOS Simulator,id=$UDID" \
  -derivedDataPath ios/build \
  CODE_SIGNING_ALLOWED=NO \
  ONLY_ACTIVE_ARCH=YES \
  build

xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
xcrun simctl install "$UDID" "$APP_PATH"
xcrun simctl launch "$UDID" "$BUNDLE_ID"
