#!/bin/sh
# Menyalin berkas aplikasi web PinaGym ke folder tujuan (dipakai saat membangun APK dan EXE).
set -e
mkdir -p "$1"
cp ./*.js ./*.css ./*.mp3 index.html manifest.webmanifest "$1"/
rm -f "$1/sw.js"
cp -r icons fonts "$1"/
for f in $(sed -n "s/^const FILES=\[\(.*\)\];.*/\1/p" boot.js | tr -d "'" | tr ',' ' '); do test -f "$1/$f"; done
test -f "$1/boot.js"
