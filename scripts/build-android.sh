#!/usr/bin/env bash
# Build the Android debug app and (optionally) install it on a connected phone.
#
#   scripts/build-android.sh            build only
#   scripts/build-android.sh install    build, then install on the one connected phone
#   scripts/build-android.sh qa install build and install "Calc QA", a separate copy with its own empty data,
#                                       for automated phone tests (the owner's real Calc is never touched)
#   scripts/build-android.sh release    signed Play bundle (.aab) with the upload key in ~/.calc-signing (EVOLUTION-PLAN
#                                       Q1, docs/BUILD-ANDROID.md section 6). Never installs anything.
#
# Why this exists: the build needs Java 21, Android SDK 36, and (on this network) a Java trust list that includes
# the Zscaler proxy certificate. docs/BUILD-ANDROID.md explains each step. Run from anywhere.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
JDK="$(ls -d "$HOME"/.local/jdks/jdk-21*/Contents/Home 2>/dev/null | head -1 || true)"
SDK="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
TRUST="$HOME/.local/jdks/cacerts-with-zscaler"
ADB="$SDK/platform-tools/adb"
VARIANT=debug; TASK=assembleDebug
if [ "${1:-}" = "qa" ]; then VARIANT=qa; TASK=assembleQa; shift; fi
if [ "${1:-}" = "release" ]; then VARIANT=release; TASK="bundleRelease assembleRelease"; shift; fi
APK="$ROOT/android/app/build/outputs/apk/$VARIANT/app-$VARIANT.apk"
[ "$VARIANT" = release ] && APK="$ROOT/android/app/build/outputs/bundle/release/app-release.aab"
SIGNING="${CALC_KEYSTORE_PROPERTIES:-$HOME/.calc-signing/keystore.properties}"

fail() { echo "ERROR: $1" >&2; exit 1; }

[ -n "$JDK" ] || fail "Java 21 not found in ~/.local/jdks. See docs/BUILD-ANDROID.md, section 1."
[ -d "$SDK/platforms/android-36" ] || fail "Android SDK platform 36 missing. See docs/BUILD-ANDROID.md, section 1."

export JAVA_HOME="$JDK" ANDROID_HOME="$SDK"
export PATH="$JAVA_HOME/bin:$PATH"

# Only add the private trust list if it exists; off the company network it is not needed.
if [ -f "$TRUST" ]; then
  export JAVA_TOOL_OPTIONS="-Djavax.net.ssl.trustStore=$TRUST -Djavax.net.ssl.trustStorePassword=changeit"
else
  echo "Note: $TRUST not found. If Gradle fails with 'PKIX path building failed', see docs/BUILD-ANDROID.md, section 3."
fi

[ "$VARIANT" != release ] || [ -f "$SIGNING" ] || fail "No upload key settings at $SIGNING, so a release bundle would be unsigned. See docs/BUILD-ANDROID.md, section 6."
[ "$VARIANT" != release ] || [ "${1:-}" != install ] || fail "A release bundle is uploaded to Play, never installed from here."

cd "$ROOT"
echo "1/4  tests";        npm run check
echo "2/4  web build";    npm run build
echo "3/4  sync to android (copies the web app and the plugins in)"; npx cap sync android
echo "4/4  gradle $VARIANT build (the first one takes about 7 minutes)"
( cd android && ./gradlew $TASK --console=plain )

[ -f "$APK" ] || fail "Build finished but $APK is missing."
# Reminders survive a reboot only because this plugin receiver is in the app (docs/DATA-FRESHNESS.md). Fail if it is lost.
MANIFEST="$(ls "$ROOT"/android/app/build/intermediates/merged_manifests/$VARIANT/*/AndroidManifest.xml 2>/dev/null | head -1 || true)"
if [ -z "$MANIFEST" ]; then
  echo "Note: merged manifest not found for $VARIANT, so the reboot-receiver check was skipped."
else
  grep -q LocalNotificationRestoreReceiver "$MANIFEST" || fail "The app is missing LocalNotificationRestoreReceiver, so reminders would vanish when the phone restarts. Check the @capacitor/local-notifications plugin and run: npx cap sync android"
fi

echo "Built: $APK ($(du -h "$APK" | cut -f1))"
if [ "$VARIANT" = release ]; then
  "$JAVA_HOME/bin/jarsigner" -verify "$APK" >/dev/null 2>&1 || fail "The bundle is not signed. Check $SIGNING."
  RAPK="$ROOT/android/app/build/outputs/apk/release/app-release.apk"
  [ -f "$RAPK" ] || fail "The release APK is missing."
  "$(ls -d "$SDK"/build-tools/* | tail -1)/apksigner" verify --print-certs "$RAPK" | grep -q "SHA-256" || fail "The release APK is not signed."
  echo "Signed with the upload key. Bundle (for Play): $APK"
  echo "APK (to install directly, e.g. scripts/transfer-real-calc.sh): $RAPK ($(du -h "$RAPK" | cut -f1))"
fi

if [ "${1:-}" = "install" ]; then
  [ -x "$ADB" ] || fail "adb not found at $ADB"
  DEVICES="$("$ADB" devices | awk 'NR>1 && $2=="device" {print $1}')"
  COUNT="$(printf '%s\n' "$DEVICES" | grep -c . || true)"
  [ "$COUNT" -ge 1 ] || fail "No phone found. Replug, unlock, choose File transfer, accept the debugging prompt. See docs/BUILD-ANDROID.md, section 4."
  [ "$COUNT" -eq 1 ] || fail "More than one device is connected. Unplug the others, or run adb -s <serial> install yourself."
  "$ADB" -s "$DEVICES" install -r "$APK"
  echo "Installed on $DEVICES."
fi
