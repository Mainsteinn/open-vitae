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
# A picture of the screen, printed into the log (base64) so a failure can be looked at.
adb exec-out screencap -p > screen.png && echo "--- screenshot (base64 png)" && base64 -w 0 screen.png && echo && echo "--- end screenshot"
for i in 1 2 3; do
  adb shell uiautomator dump --compressed /sdcard/ui.xml && break
  sleep 5
done
adb shell cat /sdcard/ui.xml | tr '>' '\n' | grep -oE '(text|content-desc)="[^"]+"' | head -60 | tee ui.txt
if ! grep -qiE "Personal details|Kişisel bilgiler" ui.txt; then echo "::error::The CV editor did not appear"; exit 1; fi
echo "### Launch check: the app opens and shows the editor" >> "$GITHUB_STEP_SUMMARY"
