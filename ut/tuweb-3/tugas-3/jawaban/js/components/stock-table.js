/* stock-table.js - komponen <ba-stock-table> (halaman Stok Bahan Ajar)
   Props : items, upbjjList, kategoriList
   Emits : tambah (item), ubah (item), hapus (kode)
   Data stok dimiliki oleh root; komponen hanya menampilkan dan meminta perubahan lewat emit. */

function formStokKosong() {
  return { kode: "", judul: "", kategori: "", upbjj: "", lokasiRak: "", harga: "", qty: "", safety: "", catatanHTML: "" };
}

window.StockTableComponent = {
  props: {
    items: { type: Array, required: true },
    upbjjList: { type: Array, required: true },
    kategoriList: { type: Array, required: true },
  },
  emits: ["tambah", "ubah", "hapus"],

  data() {
    return {
      // filter
      filterUpbjj: "",
      filterKategori: "",
      filterMenipis: false,   // qty < safety (dan belum kosong)
      filterKosong: false,    // qty = 0
      // sort
      sortField: "judul",
      sortAsc: true,
      // formulir tambah / edit
      form: formStokKosong(),
      modeEdit: false,
      errors: {},
      // tooltip catatan
      hoverKode: null,
      // modal konfirmasi hapus
      itemHapus: null,
      pesan: "",
    };
  },

  computed: {
    // dependent options: kategori hanya yang ada di UT-Daerah terpilih
    kategoriTersedia() {
      if (!this.filterUpbjj) return [];
      const ada = this.items.filter((b) => b.upbjj === this.filterUpbjj).map((b) => b.kategori);
      return this.kategoriList.filter((k) => ada.includes(k));
    },

    // filter lalu sort; di-cache oleh computed
    dataTampil() {
      const adaKondisi = this.filterMenipis || this.filterKosong;
      const hasil = this.items.filter((b) => {
        if (this.filterUpbjj && b.upbjj !== this.filterUpbjj) return false;
        if (this.filterKategori && b.kategori !== this.filterKategori) return false;
        if (adaKondisi) {
          const menipis = b.qty > 0 && b.qty < b.safety;
          const kosong = b.qty === 0;
          if (!((this.filterMenipis && menipis) || (this.filterKosong && kosong))) return false;
        }
        return true;
      });
      const arah = this.sortAsc ? 1 : -1;
      const f = this.sortField;
      return [...hasil].sort((a, b) => {
        if (typeof a[f] === "string") return a[f].localeCompare(b[f], "id") * arah;
        return (a[f] - b[f]) * arah;
      });
    },

    jumlahReorder() {
      return this.items.filter((b) => b.qty < b.safety || b.qty === 0).length;
    },
  },

  watch: {
    // Watcher 1: UT-Daerah berubah -> reset kategori (dependent options)
    filterUpbjj() {
      this.filterKategori = "";
    },
    // Watcher 2: kode barang otomatis huruf kapital saat diketik
    "form.kode"(nilai) {
      const kapital = nilai.toUpperCase();
      if (kapital !== nilai) this.form.kode = kapital;
    },
  },

  methods: {
    // ----- sort -----
    urutkan(field) {
      if (this.sortField === field) this.sortAsc = !this.sortAsc;
      else { this.sortField = field; this.sortAsc = true; }
    },
    panah(field) {
      if (this.sortField !== field) return "fa-sort text-muted";
      return this.sortAsc ? "fa-sort-up" : "fa-sort-down";
    },
    resetFilter() {
      this.filterUpbjj = "";
      this.filterKategori = "";
      this.filterMenipis = false;
      this.filterKosong = false;
      this.sortField = "judul";
      this.sortAsc = true;
    },

    // ----- formulir tambah / edit -----
    validasi() {
      const f = this.form, e = {};
      if (!f.kode.trim()) e.kode = "Kode wajib diisi.";
      else if (!this.modeEdit && this.items.some((b) => b.kode === f.kode.trim())) e.kode = "Kode sudah dipakai.";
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
    // dipanggil oleh klik tombol Simpan dan oleh tombol keyboard Enter
    simpan() {
      if (!this.validasi()) return;
      const f = this.form;
      const item = {
        kode: f.kode.trim(),
        judul: f.judul.trim(),
        kategori: f.kategori,
        upbjj: f.upbjj,
        lokasiRak: f.lokasiRak.trim(),
        harga: Number(f.harga),
        qty: Number(f.qty),
        safety: Number(f.safety),
        catatanHTML: f.catatanHTML.trim(),
      };
      this.$emit(this.modeEdit ? "ubah" : "tambah", item);
      this.pesan = "Data " + item.kode + (this.modeEdit ? " diperbarui." : " ditambahkan.");
      this.batal();
    },
    mulaiEdit(item) {
      this.modeEdit = true;
      this.form = { ...item };
      this.errors = {};
      this.pesan = "";
    },
    // dipanggil oleh tombol Batal dan tombol keyboard Esc
    batal() {
      this.modeEdit = false;
      this.form = formStokKosong();
      this.errors = {};
    },

    // ----- tooltip (event mouse) -----
    tampilkanCatatan(kode) { this.hoverKode = kode; },
    sembunyikanCatatan() { this.hoverKode = null; },

    // ----- hapus dengan konfirmasi -----
    mintaHapus(item) { this.itemHapus = item; },
    batalHapus() { this.itemHapus = null; },
    konfirmasiHapus() {
      if (!this.itemHapus) return;
      const kode = this.itemHapus.kode;
      this.$emit("hapus", kode);
      this.pesan = "Data " + kode + " dihapus.";
      this.itemHapus = null;
    },
  },
  template: "#tpl-stock",
};
