/* tracking-app.js - logika Vue untuk tracking.html (Halaman 2: Tracking DO)
   Data awal diambil dari dataBahanAjar.js (dimuat lebih dulu di tracking.html). */

const { createApp } = Vue;

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// "2025-08-25" -> "25 Agustus 2025" (format: tanggal bulan tahun)
function formatTanggal(iso) {
  const [t, b, h] = String(iso).split("-").map(Number);
  if (!t || !b || !h) return iso;
  return h + " " + BULAN[b - 1] + " " + t;
}

// Tanggal lokal hari ini dalam bentuk "YYYY-MM-DD" (untuk <input type="date">)
function hariIniISO() {
  const d = new Date();
  const dua = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + dua(d.getMonth() + 1) + "-" + dua(d.getDate());
}

function formKosong() {
  return { nim: "", nama: "", ekspedisi: "", paket: "", tanggalKirim: hariIniISO(), total: 0 };
}

createApp({
  data() {
    return {
      pengirimanList: dataBahanAjar.pengirimanList,
      paketList: dataBahanAjar.paket,
      stok: dataBahanAjar.stok,
      tracking: JSON.parse(JSON.stringify(dataBahanAjar.tracking)), // { "DO...": {...} }

      // pencarian
      kataCari: "",
      jenisCari: "nomor",   // nomor | nim
      sudahCari: false,
      hasil: [],            // array of { nomor, ...data DO }

      // formulir DO baru
      form: formKosong(),
      errors: {},
      pesan: "",
    };
  },

  computed: {
    // Nomor DO otomatis: DO + tahun berjalan + nomor urut 3 digit (DO2025-001, DO2025-002, ...)
    nomorDOBaru() {
      const tahun = new Date().getFullYear();
      const pola = new RegExp("^DO" + tahun + "-(\\d+)$");
      let terbesar = 0;
      Object.keys(this.tracking).forEach((nomor) => {
        const m = pola.exec(nomor);
        if (m) terbesar = Math.max(terbesar, Number(m[1]));
      });
      return "DO" + tahun + "-" + String(terbesar + 1).padStart(3, "0");
    },

    // Paket yang sedang dipilih pada formulir (objek), null bila belum dipilih
    paketDipilih() {
      return this.paketList.find((p) => p.kode === this.form.paket) || null;
    },

    // Isi paket: kode mata kuliah -> judul dari data stok
    isiPaket() {
      if (!this.paketDipilih) return [];
      return this.paketDipilih.isi.map((kode) => {
        const s = this.stok.find((x) => x.kode === kode);
        return { kode, judul: s ? s.judul : "(tidak ada di stok)" };
      });
    },

    daftarDO() {
      return Object.keys(this.tracking);
    },
  },

  watch: {
    // Watcher 1: pilih paket -> total harga terisi otomatis dari data paket
    "form.paket"(kodePaket) {
      const p = this.paketList.find((x) => x.kode === kodePaket);
      this.form.total = p ? p.harga : 0;
    },
    // Watcher 2: kolom pencarian dikosongkan -> hasil lama dibersihkan
    kataCari(nilai) {
      if (nilai.trim() === "") {
        this.sudahCari = false;
        this.hasil = [];
      }
    },
  },

  methods: {
    rupiah(n) {
      return "Rp " + Number(n).toLocaleString("id-ID");
    },
    tanggal(iso) {
      return formatTanggal(iso);
    },
    namaPaket(kode) {
      const p = this.paketList.find((x) => x.kode === kode);
      return p ? p.kode + " - " + p.nama : kode;
    },

    // ----- pencarian -----
    cari() {
      const kata = this.kataCari.trim().toLowerCase();
      if (kata === "") return;
      this.sudahCari = true;
      this.hasil = this.daftarDO
        .filter((nomor) => {
          if (this.jenisCari === "nim") return String(this.tracking[nomor].nim).toLowerCase() === kata;
          return nomor.toLowerCase() === kata;
        })
        .map((nomor) => ({ nomor, ...this.tracking[nomor] }));
    },
    resetCari() {
      this.kataCari = "";
      this.sudahCari = false;
      this.hasil = [];
    },

    // ----- DO baru -----
    validasi() {
      const f = this.form, e = {};
      if (!/^\d{5,}$/.test(f.nim.trim())) e.nim = "NIM berupa angka (minimal 5 digit).";
      if (f.nama.trim().length < 3) e.nama = "Nama minimal 3 karakter.";
      if (!f.ekspedisi) e.ekspedisi = "Pilih ekspedisi.";
      if (!f.paket) e.paket = "Pilih paket bahan ajar.";
      if (!f.tanggalKirim) e.tanggalKirim = "Tanggal kirim wajib diisi.";
      this.errors = e;
      return Object.keys(e).length === 0;
    },
    isiHariIni() {
      this.form.tanggalKirim = hariIniISO();
    },
    simpanDO() {
      if (!this.validasi()) return;
      const f = this.form;
      const nomor = this.nomorDOBaru;
      const eks = this.pengirimanList.find((x) => x.kode === f.ekspedisi);
      this.tracking[nomor] = {
        nim: f.nim.trim(),
        nama: f.nama.trim(),
        status: "Diproses",
        ekspedisi: eks ? eks.nama : f.ekspedisi,
        tanggalKirim: f.tanggalKirim,
        paket: f.paket,
        total: f.total,
        perjalanan: [{ waktu: new Date().toLocaleString("id-ID"), keterangan: "Delivery order dibuat" }],
      };
      this.pesan = "DO " + nomor + " berhasil dibuat. Cari dengan nomor tersebut untuk melihat statusnya.";
      this.form = formKosong();
      this.errors = {};
    },
  },
}).mount("#app");
