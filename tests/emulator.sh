#!/bin/bash
# 在模擬手機上裝起來，走開場到首頁，留下畫面
P=com.susanchiu.jiyu; mkdir -p shots
adb install -r android/app/build/outputs/apk/debug/app-debug.apk; adb logcat -c
adb shell am start -W -n $P/.MainActivity; sleep 1; adb exec-out screencap -p > shots/0-splash.png; sleep 20
shot() { adb exec-out screencap -p > shots/$1.png; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > shots/$1.xml; echo "== $1"; grep -o 'text="[^"]\+"' shots/$1.xml | head -40 | tr '\n' ' '; echo; }
tap() { B=$(grep -o "text=\"$1\"[^>]*bounds=\"[^\"]*\"" shots/$2.xml | head -1 | grep -o '\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]' | tr -c '0-9\n' ' '); set -- $B; [ -n "$4" ] && adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 4; }
shot 1-start
W=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1); echo "螢幕 $W"
tap 攝影 1-start; tap 日文 1-start; shot 2-picked
adb shell pidof $P || { echo "App 沒有開著"; adb logcat -d | grep -E "AndroidRuntime|chromium" | tail -40; exit 1; }
adb logcat -d | grep -E "Capacitor/Console|FATAL|crash detected" | tail -20
adb logcat -d | grep -qE "FATAL EXCEPTION.*|crash detected" && exit 1; exit 0
