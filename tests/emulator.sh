#!/bin/bash
# 在模擬手機上裝起來，走開場到首頁，留下畫面
P=com.susanchiu.jiyu; mkdir -p shots
# 模擬機桌面自己的「沒有回應」視窗會蓋住 App，先關掉
adb shell settings put global hide_error_dialogs 1; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null
adb install -r android/app/build/outputs/apk/debug/app-debug.apk; adb logcat -c
adb shell am start -W -n $P/.MainActivity; sleep 1; adb exec-out screencap -p > shots/0-splash.png; sleep 20
shot() { adb exec-out screencap -p > shots/$1.png; adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb exec-out cat /sdcard/u.xml > shots/$1.xml; echo "== $1"; grep -o 'text="[^"]\+"' shots/$1.xml | head -40 | tr '\n' ' '; echo; }
tap() { B=$(grep -o "text=\"$1\"[^>]*bounds=\"[^\"]*\"" shots/$2.xml | head -1 | grep -o '\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]' | tr -c '0-9\n' ' '); set -- $B; [ -n "$4" ] && adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 4; }
shot 1-start
W=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1); echo "螢幕 $W"
tap 攝影 1-start; tap 日文 1-start; shot 2-picked
adb shell pidof $P || { echo "App 沒有開著"; adb logcat -d | grep -E "AndroidRuntime|chromium" | tail -40; exit 1; }
# 畫面上真的要有技遇的字，被別的視窗蓋住不算通過
for s in 1-start 2-picked; do grep -q "package=\"$P\"" shots/$s.xml && grep -q 'text="攝影"' shots/$s.xml || { echo "$s 看不到技遇的畫面"; exit 1; }; done
adb logcat -d | grep -E "Capacitor/Console|FATAL|crash detected" | tail -20
adb logcat -d | grep -qE "FATAL EXCEPTION.*|crash detected" && exit 1; exit 0
