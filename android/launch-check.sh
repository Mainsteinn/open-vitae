#!/bin/sh
# Installs the APK on the CI emulator, opens it, and fails if the app crashes or the page
# does not appear. Prints the crash log, so a failure says why.
set -u
PKG=dev.mainstein.openvitae
adb install -r android/out/open-vitae.apk || exit 1
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity"
sleep 25
echo "--- app and WebView log"
adb logcat -d | grep -iE "$PKG|chromium|cr_|AndroidRuntime|WebView|FATAL|DEBUG" | tail -150
echo "--- crash log"
adb logcat -d -b crash | tee crash.txt
if [ -s crash.txt ]; then echo "::error::The app crashed on launch"; exit 1; fi
if ! adb shell pidof "$PKG" >/dev/null; then echo "::error::The app is not running after launch"; exit 1; fi
# WebView text is not visible to uiautomator, so judge the screen itself: a blank or
# error page compresses to a few KB, the rendered editor to tens of KB.
adb exec-out screencap -p > screen.png
SIZE=$(wc -c < screen.png)
echo "Screenshot: $SIZE bytes"
if [ "$SIZE" -lt 15000 ]; then
  echo "--- screenshot (base64 png)"; base64 -w 0 screen.png; echo; echo "--- end screenshot"
  echo "::error::The screen looks empty: the page did not render"; exit 1
fi
echo "### Launch check: the app opens and renders the editor" >> "$GITHUB_STEP_SUMMARY"
