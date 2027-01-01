#!/usr/bin/env bash
# Install the release APK on the emulator, start it, and keep whatever it says.
mkdir -p "$GITHUB_WORKSPACE/smoke-out"
OUT="$GITHUB_WORKSPACE/smoke-out"
APK=$(ls "$GITHUB_WORKSPACE"/expo/android/app/build/outputs/apk/release/*.apk | head -1)
PKG=com.marwan.reeffrenzy
adb install -r "$APK" > "$OUT/install.txt" 2>&1
adb logcat -c
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >> "$OUT/install.txt" 2>&1
sleep 45
adb shell pidof $PKG > "$OUT/pid.txt" 2>&1 || echo "NOT RUNNING" > "$OUT/pid.txt"
adb exec-out screencap -p > "$OUT/screen.png"
adb shell input tap 600 56; sleep 5
adb exec-out screencap -p > "$OUT/arabic.png"
adb shell input tap 135 251; sleep 20
adb exec-out screencap -p > "$OUT/play.png"
adb shell input swipe 560 260 560 260 4000; sleep 8
adb exec-out screencap -p > "$OUT/play2.png"
adb shell pidof $PKG > "$OUT/pid-after.txt" 2>&1 || echo "NOT RUNNING" > "$OUT/pid-after.txt"
adb logcat -d -b crash > "$OUT/crash.txt" 2>&1
adb logcat -d | grep -E "AndroidRuntime|ReactNative|FATAL|reeffrenzy|libc  |DEBUG   " | tail -400 > "$OUT/log.txt"
