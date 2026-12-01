/* api.js - data service: mengambil JSON dan file template lewat fetch()
   Catatan: fetch() butuh server HTTP (Live Server / php -S), tidak bisa lewat file://. */

const ApiService = {
  _cache: null,

  // Satu kali fetch, hasilnya disimpan (cache) agar tidak diambil ulang
  async getData() {
    if (this._cache) return this._cache;

    const res = await fetch("data/dataBahanAjar.json");
    if (!res.ok) throw new Error("Gagal memuat data JSON (" + res.status + ")");
    const mentah = await res.json();

    this._cache = {
      upbjjList: mentah.upbjjList || [],
      kategoriList: mentah.kategoriList || [],
      pengirimanList: mentah.pengirimanList || [],
      paket: mentah.paket || [],
      stok: mentah.stok || [],
      tracking: this.ratakanTracking(mentah.tracking || []),
    };
    return this._cache;
  },

  // Di JSON, tracking berupa array objek { "DO2025-0001": {...} }.
  // Diratakan menjadi array record { nomorDO, ...data } dan nomor DO yang kembar dibuang.
  ratakanTracking(daftar) {
    const hasil = [];
    const sudah = new Set();
    daftar.forEach((obj) => {
      Object.keys(obj).forEach((nomorDO) => {
        if (sudah.has(nomorDO)) return;
        sudah.add(nomorDO);
        hasil.push({ nomorDO, ...obj[nomorDO] });
      });
    });
    return hasil;
  },

  // Mengambil isi file templates/<nama>.html sebagai teks
  async getTemplate(nama) {
    const res = await fetch("templates/" + nama + ".html");
    if (!res.ok) throw new Error("Gagal memuat template " + nama);
    return res.text();
  },
};
