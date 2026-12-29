#!/bin/sh
# Mencatat versi terbaru ke cabang "info" supaya aplikasi yang terpasang tahu ada pembaruan.
# Pemakaian: sh info-versi.sh <android|windows> <versi> <berkas> (butuh GH_TOKEN)
set -e
R=repos/$GITHUB_REPOSITORY
U="https://github.com/$GITHUB_REPOSITORY/releases/download/$1-v$2/$(basename "$3")"
H=$(sha256sum "$3" | cut -d' ' -f1)
MB=$(( ($(wc -c < "$3") + 524288) / 1048576 ))
printf '{"v":"%s","u":"%s","mb":%s,"h":"%s"}\n' "$2" "$U" "$MB" "$H" > info.json
cat info.json
# pastikan berkasnya sudah bisa diunduh dan sama persis sebelum diumumkan
curl -sfL --retry 5 --retry-delay 5 -o cek.bin "$U"
test "$(sha256sum cek.bin | cut -d' ' -f1)" = "$H"
rm -f cek.bin
for i in 1 2 3 4 5; do
  S=$(gh api "$R/contents/$1.json?ref=info" -q .sha 2>/dev/null || true)
  if gh api -X PUT "$R/contents/$1.json" -f message="$1 $2" -f branch=info -f content="$(base64 -w0 info.json)" ${S:+-f sha="$S"} > /dev/null; then echo "Versi $2 diumumkan"; exit 0; fi
  sleep 4
done
exit 1
