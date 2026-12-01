/* stok-app.js - logika Vue untuk stok.html (Halaman 1: Stok Bahan Ajar)
   Data awal diambil dari dataBahanAjar.js (dimuat lebih dulu di stok.html). */

const { createApp } = Vue;

// Bentuk kosong formulir (dipakai saat tambah dan saat reset)
function formKosong() {
  return { kode: "", judul: "", kategori: "", upbjj: "", lokasiRak: "", harga: "", qty: "", safety: "", catatanHTML: "" };
}

createApp({
  data() {
    return {
      // --- data sumber (salinan, supaya data asli tidak ikut berubah) ---
      upbjjList: [...dataBahanAjar.upbjjList],
      kategoriList: [...dataBahanAjar.kategoriList],
      stok: JSON.parse(JSON.stringify(dataBahanAjar.stok)),

      // --- filter dan sort ---
      filterUpbjj: "",
      filterKategori: "",
      hanyaReorder: false,
      urutBerdasarkan: "judul", // judul | qty | harga
      arahUrut: "asc",          // asc | desc

      // --- formulir tambah / edit ---
      form: formKosong(),
      modeEdit: false,          // false = tambah, true = edit
      errors: {},
      pesan: "",

      // --- tooltip catatan ---
      hoverKode: null,
    };
  },

  computed: {
    // Dependent options: kategori yang tersedia hanya yang ada di UT-Daerah terpilih
    kategoriTersedia() {
      if (!this.filterUpbjj) return [];
      const ada = this.stok.filter((s) => s.upbjj === this.filterUpbjj).map((s) => s.kategori);
      return this.kategoriList.filter((k) => ada.includes(k));
    },

    // Butuh re-order: qty < safety (termasuk qty = 0)
    stokReorder() {
      return this.stok.filter((s) => s.qty < s.safety || s.qty === 0);
    },
    jumlahReorder() {
      return this.stokReorder.length;
    },

    // Hasil akhir: filter lalu sort. Computed di-cache, hanya dihitung ulang
    // bila salah satu data yang dipakai berubah (tidak recompute di setiap render).
    stokTampil() {
      let hasil = this.stok.filter((s) => {
        if (this.filterUpbjj && s.upbjj !== this.filterUpbjj) return false;
        if (this.filterKategori && s.kategori !== this.filterKategori) return false;
        if (this.hanyaReorder && !(s.qty < s.safety || s.qty === 0)) return false;
        return true;
      });
      const arah = this.arahUrut === "asc" ? 1 : -1;
      const kunci = this.urutBerdasarkan;
      return [...hasil].sort((a, b) => {
        const x = a[kunci], y = b[kunci];
        if (typeof x === "string") return x.localeCompare(y, "id") * arah;
        return (x - y) * arah;
      });
    },

    ringkasan() {
      const r = { aman: 0, menipis: 0, kosong: 0 };
      this.stok.forEach((s) => { r[this.statusStok(s).kunci]++; });
      return r;
    },
  },

  watch: {
    // Watcher 1: ganti UT-Daerah -> kategori lama tidak relevan lagi, reset
    filterUpbjj() {
      this.filterKategori = "";
    },
    // Watcher 2: jumlah item yang perlu re-order ditampilkan di judul tab browser
    jumlahReorder: {
      immediate: true,
      handler(n) {
        document.title = (n > 0 ? "(" + n + ") " : "") + "Stok Bahan Ajar - SITTA";
      },
    },
  },

  methods: {
    // ----- format teks -----
    rupiah(n) {
      return "Rp " + Number(n).toLocaleString("id-ID");
    },
    buah(n) {
      return n + " buah";
    },

    // ----- status stok: Aman / Menipis / Kosong -----
    statusStok(s) {
      if (s.qty === 0) return { kunci: "kosong", label: "Kosong", ikon: "fa-circle-xmark", kelas: "status-kosong" };
      if (s.qty < s.safety) return { kunci: "menipis", label: "Menipis", ikon: "fa-triangle-exclamation", kelas: "status-menipis" };
      return { kunci: "aman", label: "Aman", ikon: "fa-circle-check", kelas: "status-aman" };
    },

    // ----- sort -----
    urutkan(kolom) {
      if (this.urutBerdasarkan === kolom) {
        this.arahUrut = this.arahUrut === "asc" ? "desc" : "asc";
      } else {
        this.urutBerdasarkan = kolom;
        this.arahUrut = "asc";
      }
    },
    panah(kolom) {
      if (this.urutBerdasarkan !== kolom) return "fa-sort text-muted";
      return this.arahUrut === "asc" ? "fa-sort-up" : "fa-sort-down";
    },

    resetFilter() {
      this.filterUpbjj = "";
      this.filterKategori = "";
      this.hanyaReorder = false;
      this.urutBerdasarkan = "judul";
      this.arahUrut = "asc";
    },

    // ----- tooltip catatan (event mouse) -----
    tampilkanCatatan(kode) { this.hoverKode = kode; },
    sembunyikanCatatan() { this.hoverKode = null; },

    // ----- formulir tambah / edit -----
    validasi() {
      const f = this.form, e = {};
      const kode = f.kode.trim().toUpperCase();
      if (!kode) e.kode = "Kode wajib diisi.";
      else if (!this.modeEdit && this.stok.some((s) => s.kode === kode)) e.kode = "Kode sudah dipakai.";
      if (!f.judul.trim()) e.judul = "Judul wajib diisi.";
      if (!f.kategori) e.kategori = "Pilih kategori.";
      if (!f.upbjj) e.upbjj = "Pilih UT-Daerah.";
      if (!f.lokasiRak.trim()) e.lokasiRak = "Lokasi rak wajib diisi.";
      for (const k of ["harga", "qty", "safety"]) {
        const v = Number(f[k]);
        if (f[k] === "" || !Number.isInteger(v) || v < 0) e[k] = "Isi bilangan bulat 0 atau lebih.";
      }
      this.errors = e;
      return Object.keys(e).length === 0;
    },

    simpan() {
      if (!this.validasi()) return;
      const f = this.form;
      const item = {
        kode: f.kode.trim().toUpperCase(),
        judul: f.judul.trim(),
        kategori: f.kategori,
        upbjj: f.upbjj,
        lokasiRak: f.lokasiRak.trim(),
        harga: Number(f.harga),
        qty: Number(f.qty),
        safety: Number(f.safety),
        catatanHTML: f.catatanHTML.trim(),
      };
      if (this.modeEdit) {
        const i = this.stok.findIndex((s) => s.kode === item.kode);
        this.stok.splice(i, 1, item);
        this.pesan = "Data " + item.kode + " berhasil diperbarui.";
      } else {
        this.stok.push(item);
        this.pesan = "Data " + item.kode + " berhasil ditambahkan.";
      }
      this.batal();
    },

    mulaiEdit(s) {
      this.modeEdit = true;
      this.form = { ...s };
      this.errors = {};
      this.pesan = "";
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    batal() {
      this.modeEdit = false;
      this.form = formKosong();
      this.errors = {};
    },
  },
}).mount("#app");
