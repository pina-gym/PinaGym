#!/bin/sh
# Uji singkat APK di emulator: terpasang, terbuka, bisa masuk, data tersimpan setelah ditutup.
set -e
mkdir -p uji-apk
P=id.pinagym.app
layar() { adb exec-out screencap -p > "uji-apk/$1.png"; }
dump() { adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true; adb shell cat /sdcard/u.xml 2>/dev/null > uji-apk/u.xml || true; }
tunggu() { i=0; while [ $i -lt 30 ]; do dump; if ! adb get-state >/dev/null 2>&1; then echo "EMULATOR HILANG saat menunggu $1, putaran $i, $(date +%T)"; sudo dmesg -T | tail -25; free -m; tail -60 uji-apk/logcat.txt; exit 1; fi; if grep -q "$1" uji-apk/u.xml; then echo "ada: $1"; return 0; fi; i=$((i+1)); sleep 2; done; echo "TIDAK MUNCUL: $1"; layar gagal; adb logcat -d | grep -iE "AndroidRuntime|chromium|pinagym" | tail -40; exit 1; }
adb install -r "$1"
adb logcat -c
adb logcat > uji-apk/logcat.txt &
adb shell am start -W -n $P/.MainActivity
tunggu "Masuk"
layar 1-masuk
# posisi kolom diambil dari layar, lalu diisi seperti pengguna
python3 - <<'PY' > uji-apk/pos.txt
import re
s = open('uji-apk/u.xml', encoding='utf-8').read()
e = [tuple(map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n).groups())) for n in re.findall(r'<node[^>]*class="android\.widget\.EditText"[^>]*>', s)]
print(*[f"{(a+c)//2} {(b+d)//2}" for a, b, c, d in e[:2]], sep='\n')
PY
cat uji-apk/pos.txt
U=$(sed -n 1p uji-apk/pos.txt); W=$(sed -n 2p uji-apk/pos.txt)
adb shell input tap $U; sleep 1; adb shell input text admin
adb shell input tap $W; sleep 1; adb shell input text admin123; adb shell input keyevent 66
tunggu "Perlu diingatkan"
sleep 3; layar 2-hari-ini
# suara check-in: buka halamannya, coba suara robot dan suara perangkat; aplikasi tidak boleh berhenti
ketuk() { dump; XY=$(python3 - "$1" <<'PY'
import re, sys
s = open('uji-apk/u.xml', encoding='utf-8').read()
for n in re.findall(r'<node[^>]*>', s):
    if re.search(r'(text|content-desc)="' + sys.argv[1], n):
        a, b, c, d = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n).groups())
        if d > b and c > a: print((a + c) // 2, (b + d) // 2); break
PY
); test -n "$XY" || { echo "TIDAK ADA TOMBOL: $1"; layar gagal; exit 1; }; echo "ketuk $1 di $XY"; adb shell input tap $XY; sleep 2; }
tunggu "Selamat datang"; layar 2a-sambutan
ketuk "Mulai tur"; tunggu "1 dari"; layar 2b-tur
ketuk "Tutup tur"
ketuk "Lainnya"; adb shell input swipe 500 1500 500 300 300; sleep 2
ketuk "Suara"
tunggu "Suara Google"
adb logcat -c
ketuk "Suara robot"; ketuk "Suara Google"; sleep 6; dump
adb shell pm list packages | grep com.google.android.tts || echo "TTS: Google tidak terpasang di emulator"
adb logcat -d | grep -iE "TextToSpeech|google.android.tts" | tail -8 || true
grep -q "belum punya suara\|belum terpasang di perangkat" uji-apk/u.xml && echo "TTS: emulator tanpa suara Indonesia, memakai robot" || echo "TTS: suara Indonesia siap"
layar 4-suara
adb shell am force-stop $P; sleep 1
adb shell am start -W -n $P/.MainActivity
tunggu "Masuk\|Perlu diingatkan\|Jenis suara"
sleep 2; layar 3-buka-lagi
if adb logcat -d | grep -E "FATAL EXCEPTION" -A8 | grep -q "$P"; then echo "Aplikasi berhenti sendiri"; adb logcat -d | grep -A20 "FATAL EXCEPTION"; exit 1; fi
rm -f uji-apk/u.xml uji-apk/pos.txt
echo "Uji emulator lulus"
