#!/usr/bin/env bash
# Install the release APK on the emulator, start it, and keep whatever it says.
mkdir -p "$GITHUB_WORKSPACE/smoke-out"
OUT="$GITHUB_WORKSPACE/smoke-out"
APK=$(ls "$GITHUB_WORKSPACE"/expo/android/app/build/outputs/apk/release/*.apk | head -1)
PKG=com.marwan.reeffrenzy
adb install -r "$APK" > "$OUT/install.txt" 2>&1
adb logcat -c
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >> "$OUT/install.txt" 2>&1
sleep 1.5
adb exec-out screencap -p > "$OUT/splash.png"
sleep 45
adb shell pidof $PKG > "$OUT/pid.txt" 2>&1 || echo "NOT RUNNING" > "$OUT/pid.txt"
adb exec-out screencap -p > "$OUT/screen.png"
adb shell input tap 600 56; sleep 5
adb exec-out screencap -p > "$OUT/arabic.png"
adb logcat -c
adb shell input tap 135 165; sleep 20
adb shell pidof $PKG > "$OUT/pid-dive.txt" 2>&1 || echo "NOT RUNNING" > "$OUT/pid-dive.txt"
adb shell dumpsys activity activities | grep -E "ResumedActivity|topActivity" > "$OUT/top-dive.txt" 2>&1
adb logcat -d | tail -1500 > "$OUT/log-dive.txt"
adb exec-out screencap -p > "$OUT/play.png"
adb shell input swipe 560 260 560 260 4000; sleep 8
adb exec-out screencap -p > "$OUT/play2.png"
i=0
for L in 0 2 4 5 7 9; do
  adb shell am force-stop $PKG
  adb shell am start -a android.intent.action.VIEW -d "'reeffrenzy:///play?level=$L&difficulty=easy'" $PKG >> "$OUT/install.txt" 2>&1
  sleep 22
  adb shell input swipe 560 260 560 260 5000; sleep 3
  adb exec-out screencap -p > "$OUT/level$L.png"
done
for r in shop ""; do
  adb shell am force-stop $PKG
  adb shell am start -a android.intent.action.VIEW -d "reeffrenzy:///$r" $PKG >> "$OUT/install.txt" 2>&1
  sleep 20
  adb exec-out screencap -p > "$OUT/${r:-menu}.png"
done
adb shell pidof $PKG > "$OUT/pid-after.txt" 2>&1 || echo "NOT RUNNING" > "$OUT/pid-after.txt"
adb logcat -d -b crash > "$OUT/crash.txt" 2>&1
adb logcat -d | grep -E "AndroidRuntime|ReactNative|FATAL|reeffrenzy|libc  |DEBUG   " | tail -400 > "$OUT/log.txt"
