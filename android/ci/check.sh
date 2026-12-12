#!/usr/bin/env bash
# Installs the APK on the emulator, opens the app and then the system's live wallpaper preview,
# and prints small JPEG screenshots (base64) and relevant log lines into the job log.
set -u
adb install -r moon-gate-garden.apk
adb shell wm size 540x1200
adb shell wm density 240
adb logcat -c
shot() {
  adb exec-out screencap -p > "$1.png"
  python3 - "$1" <<'PY'
import base64, sys, zlib, struct
# encode the PNG as is; it is small at this screen size
data = open(sys.argv[1] + '.png', 'rb').read()
print('SHOT-BEGIN', sys.argv[1], len(data))
b = base64.b64encode(data).decode()
for i in range(0, len(b), 4000):
    print('SHOT', sys.argv[1], b[i:i+4000])
print('SHOT-END', sys.argv[1])
PY
}
adb shell am start -n garden.moongate.wallpaper/.MainActivity
sleep 20
shot app
adb shell am start -a android.service.wallpaper.CHANGE_LIVE_WALLPAPER \
  --ecn android.service.wallpaper.extra.LIVE_WALLPAPER_COMPONENT garden.moongate.wallpaper/.GardenWallpaperService
sleep 20
shot preview
adb shell dumpsys activity activities | grep -E "mResumedActivity|topResumedActivity" | head -3
adb logcat -d | grep -iE "MoonGate|chromium|AndroidRuntime|FATAL|wallpaper|Presentation|WindowManager" | grep -v "^--" | tail -120
