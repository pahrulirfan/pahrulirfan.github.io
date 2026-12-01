# Contoh kode TUWEB 3

Kode dari materi dan slide TUWEB 3 (Aktivitas Belajar 12 sampai 15), sudah berupa file yang bisa langsung dibuka.
Semua memuat Vue 3 dari CDN, jadi butuh koneksi internet.

Contoh yang memakai `fetch()` (`03-fetch-json/` dan `05-latihan-bahan-ajar/`) harus dibuka lewat
Live Server atau server lokal, tidak bisa dengan klik dua kali.

| Folder | Aktivitas | Isi |
|---|---|---|
| `aktivitas-12-component/` | 12. Component | Template starter, component, props/emits/slots, computed + watch, custom directive, kartu mahasiswa |
| `aktivitas-13-canvas-animasi/` | 13. Canvas dan animasi | Canvas dasar, `requestAnimationFrame`, canvas + `ref`, `@keyframes`, animasi CSS dengan Vue, bola memantul |
| `aktivitas-14-database/` | 14. Database | SQL (CREATE, CRUD), `fetch()` JSON, Axios + Vue, latihan daftar bahan ajar |
| `aktivitas-15-panduan-tugas-3/` | 15. Panduan Tugas 3 | Latihan persiapan stok buku (1 tabel, 1 filter, 1 computed, 1 watcher) |

Jawaban Tugas Praktik 3 ada di `../tugas-3/jawaban/`.

## Perbaikan kecil dibanding teks materi

- `03-computed-watch-di-component.html`: pada watcher, kondisi `if (nilaiBaru = 60)` di materi adalah penugasan,
  diganti menjadi perbandingan `nilaiBaru < 60`.
- `02-animasi-requestanimationframe.html`: `ctx.fillStyle = 'biru'` bukan nama warna yang dikenal browser,
  diganti `'#3498db'`.
