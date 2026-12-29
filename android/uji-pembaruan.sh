#!/bin/sh
# Uji pembaruan dari dalam aplikasi: pasang versi 1.0.0, tunggu pop-up, tekan Perbarui, pasang rilis terbaru di atasnya.
set -e
mkdir -p uji-apk
P=id.pinagym.app
dump() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true; adb shell cat /sdcard/u.xml 2>/dev/null > uji-apk/u.xml || true; }
versi() { adb shell dumpsys package $P | grep versionName | head -1 | tr -d '\r' | sed 's/.*=//'; }
# tekan tombol dengan tulisan tertentu bila ada di layar
tekan() { python3 - "$1" <<'PY' > uji-apk/xy || return 1
import re, sys
s = open('uji-apk/u.xml', encoding='utf-8', errors='ignore').read()
for n in re.findall(r'<node[^>]*>', s):
    if re.search(r'(text|content-desc)="(' + sys.argv[1] + r')"', n):
        a, b, c, d = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n).groups())
        if c > a and d > b: print((a + c) // 2, (b + d) // 2); sys.exit(0)
sys.exit(1)
PY
  echo "tekan: $1"; adb shell input tap $(cat uji-apk/xy); }
adb install -r "$1"
echo "versi awal: $(versi)"; test "$(versi)" = "1.0.0"
adb shell am start -W -n $P/.MainActivity
i=0; izin=0
while [ $i -lt 90 ]; do
  sleep 2; i=$((i+1)); dump
  v=$(versi); if [ "$v" != "1.0.0" ]; then echo "BERHASIL: diperbarui dari dalam aplikasi ke $v"; break; fi
  if grep -q "Allow from this source" uji-apk/u.xml && [ $izin = 0 ]; then echo "layar izin muncul"; izin=1; tekan "Allow from this source" || true; sleep 2; adb shell input keyevent 4; sleep 2; adb shell am start -n $P/.MainActivity >/dev/null; continue; fi
  tekan "Update|Install|UPDATE|INSTALL" || tekan "Perbarui sekarang" || true
done
adb exec-out screencap -p > uji-apk/pembaruan.png || true
if [ "$(versi)" = "1.0.0" ]; then echo "GAGAL memperbarui"; grep -o 'text="[^"]\+"' uji-apk/u.xml | head -40; adb logcat -d | grep -iE "AndroidRuntime|PackageInstaller|pinagym" | tail -40; exit 1; fi
sleep 2; adb shell am start -W -n $P/.MainActivity; sleep 8; dump; grep -q "Masuk\|Uang masuk\|Perlu diingatkan" uji-apk/u.xml && echo "aplikasi terbuka setelah pembaruan"
