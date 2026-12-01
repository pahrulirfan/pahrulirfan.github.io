/* filters.js - "filter" untuk formatting teks.
   Vue 3 tidak punya fitur filter (| formatHarga) seperti Vue 2, jadi fungsinya
   dikumpulkan di satu objek dan dipasang sebagai properti global: $filters.
   Dipakai di template: {{ $filters.rupiah(item.harga) }} */

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const Filters = {
  // 65000 -> "Rp 65.000"
  rupiah(angka) {
    return "Rp " + Number(angka).toLocaleString("id-ID");
  },

  // 28 -> "28 buah"
  buah(angka) {
    return Number(angka).toLocaleString("id-ID") + " buah";
  },

  // "2025-08-25" (atau "2025-08-25 10:12:20") -> "25 Agustus 2025"
  tanggal(nilai) {
    const bagian = String(nilai).slice(0, 10).split("-").map(Number);
    if (bagian.length !== 3 || bagian.some((n) => !n)) return nilai;
    return bagian[2] + " " + BULAN[bagian[1] - 1] + " " + bagian[0];
  },

  // Date -> "YYYY-MM-DD" (waktu lokal), untuk <input type="date"> dan data tanggal
  isoTanggal(d = new Date()) {
    const dua = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + dua(d.getMonth() + 1) + "-" + dua(d.getDate());
  },

  // Date -> "YYYY-MM-DD HH:MM:SS" (waktu lokal), sama dengan format data perjalanan
  waktuLokal(d = new Date()) {
    const dua = (n) => String(n).padStart(2, "0");
    return Filters.isoTanggal(d) + " " + dua(d.getHours()) + ":" + dua(d.getMinutes()) + ":" + dua(d.getSeconds());
  },
};
