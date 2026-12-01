/* order-form.js - komponen <order-form> (input Delivery Order baru)
   Props : paket, pengirimanList, daftarDo, stok
   Emits : buat (record DO baru) */

function formDOKosong() {
  return { nim: "", nama: "", ekspedisi: "", paket: "", tanggalKirim: Filters.isoTanggal(), total: 0 };
}

window.OrderFormComponent = {
  props: {
    paket: { type: Array, required: true },
    pengirimanList: { type: Array, required: true },
    daftarDo: { type: Array, required: true },
    stok: { type: Array, required: true },
  },
  emits: ["buat"],

  data() {
    return { form: formDOKosong(), errors: {} };
  },

  computed: {
    // DO + tahun berjalan + nomor urut 3 digit: DO2026-001, DO2026-002, ...
    nomorDOBaru() {
      const tahun = new Date().getFullYear();
      const pola = new RegExp("^DO" + tahun + "-(\\d+)$");
      let terbesar = 0;
      this.daftarDo.forEach((d) => {
        const m = pola.exec(d.nomorDO);
        if (m) terbesar = Math.max(terbesar, Number(m[1]));
      });
      return "DO" + tahun + "-" + String(terbesar + 1).padStart(3, "0");
    },
    paketDipilih() {
      return this.paket.find((p) => p.kode === this.form.paket) || null;
    },
    isiPaket() {
      if (!this.paketDipilih) return [];
      return this.paketDipilih.isi.map((k) => {
        const s = this.stok.find((x) => x.kode === k);
        return { kode: k, judul: s ? s.judul : "(tidak ada di stok)" };
      });
    },
  },

  watch: {
    // Watcher 1: pilih paket -> total harga terisi otomatis
    "form.paket"(kode) {
      const p = this.paket.find((x) => x.kode === kode);
      this.form.total = p ? p.harga : 0;
    },
    // Watcher 2: NIM hanya boleh angka
    "form.nim"(nilai) {
      const angka = nilai.replace(/\D/g, "");
      if (angka !== nilai) this.form.nim = angka;
    },
  },

  methods: {
    isiHariIni() {
      this.form.tanggalKirim = Filters.isoTanggal();
    },
    validasi() {
      const f = this.form, e = {};
      if (f.nim.length < 5) e.nim = "NIM berupa angka (minimal 5 digit).";
      if (f.nama.trim().length < 3) e.nama = "Nama minimal 3 karakter.";
      if (!f.ekspedisi) e.ekspedisi = "Pilih ekspedisi.";
      if (!f.paket) e.paket = "Pilih paket bahan ajar.";
      if (!f.tanggalKirim) e.tanggalKirim = "Tanggal kirim wajib diisi.";
      this.errors = e;
      return Object.keys(e).length === 0;
    },
    // dipanggil oleh tombol Simpan dan oleh tombol keyboard Enter
    simpan() {
      if (!this.validasi()) return;
      const f = this.form;
      const eks = this.pengirimanList.find((x) => x.kode === f.ekspedisi);
      this.$emit("buat", {
        nomorDO: this.nomorDOBaru,
        nim: f.nim,
        nama: f.nama.trim(),
        status: "Diproses",
        ekspedisi: eks ? eks.nama : f.ekspedisi,
        tanggalKirim: f.tanggalKirim,
        paket: f.paket,
        total: f.total,
        perjalanan: [{ waktu: Filters.waktuLokal(), keterangan: "Delivery order dibuat" }],
      });
      this.form = formDOKosong();
      this.errors = {};
    },
  },
  template: "#tpl-order",
};
