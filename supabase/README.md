# Database PinaGym: kode sambung

Data kerja tetap di perangkat. Server dipakai untuk sinkron antar perangkat dan backup harian.

## Pasang untuk gym baru
1. Buat project Supabase untuk gym itu.
2. SQL Editor: jalankan `pinagym_kode.sql` sekali (aman diulang). Tidak perlu membuat user di Authentication.
3. Buka Generator Kode, tab Kode Sambung: isi nama gym, Project URL, dan anon/publishable key. Kosongkan kode toko untuk gym baru. Jangan pakai `service_role`.
4. Perangkat pertama: masuk sebagai admin, kosongkan data contoh, buka **Backup Database**, tempel kode, pilih **Buat gym baru & unggah data ini**.
5. Perangkat lain: tempel kode yang sama, pilih **Gabung**. Data di perangkat itu diganti dengan data gym.

## Keamanan
Tabel terkunci dan hanya bisa diakses lewat fungsi `pinagym_*` dengan kode gym acak 32 karakter. Siapa pun yang memegang kode sambung bisa membaca dan mengubah data gym, jadi jangan dibagikan.

## Cara lama
`backup.sql` dan `sync.sql` (akun email/password) hanya untuk perangkat yang sudah terhubung sebelum versi v44. `legacy-schema.sql` tidak dipakai lagi.
