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
adb shell uiautomator dump /sdcard/ui.xml >/dev/null
adb shell cat /sdcard/ui.xml | grep -o 'text="[^"]*"' | sed 's/text=//' | grep -v '""' | head -40 | tee ui.txt
if ! grep -qiE "Personal details|Kişisel bilgiler" ui.txt; then echo "::error::The CV editor did not appear"; exit 1; fi
echo "### Launch check: the app opens and shows the editor" >> "$GITHUB_STEP_SUMMARY"
