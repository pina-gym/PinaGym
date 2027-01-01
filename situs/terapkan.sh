#!/bin/bash
# Mengubah salinan yang akan tayang di situs menjadi versi DEMO.
# Dijalankan hanya oleh workflow GitHub Pages, jadi aplikasi Android dan Windows tetap versi lengkap.
set -euo pipefail
cp situs/demo.js situs/demo.css situs/sw.js .
rm -f manifest.webmanifest
sed -i -E '/rel="manifest"/d; /name="(apple-)?mobile-web-app/d; s#<title>PinaGym</title>#<title>PinaGym, versi demo</title>#; s#<link rel="stylesheet" href="tur.css">#&\n<link rel="stylesheet" href="demo.css">#; s#<script src="boot.js">#<script src="demo.js"></script>\n&#' index.html
grep -q 'src="demo.js"' index.html && grep -q 'href="demo.css"' index.html && ! grep -q 'rel="manifest"' index.html
