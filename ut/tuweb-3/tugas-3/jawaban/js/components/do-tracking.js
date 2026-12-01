/* do-tracking.js - komponen <do-tracking> (halaman Tracking Delivery Order)
   Props : daftarDo, paket, stok, fokus
   Emits : tambah-progress ({ nomorDO, progress })
   Keyboard: Enter = cari, Esc = reset pencarian */

window.DoTrackingComponent = {
  props: {
    daftarDo: { type: Array, required: true },
    paket: { type: Array, required: true },
    stok: { type: Array, required: true },
    fokus: { type: String, default: "" }, // nomor DO yang harus langsung ditampilkan
  },
  emits: ["tambah-progress"],

  data() {
    return {
      kataCari: "",     // isi kolom input
      kataDicari: "",   // kata kunci yang sudah di-submit (Enter / tombol Cari)
      progressBaru: {}, // { [nomorDO]: "teks keterangan" }
      errorProgress: {},
    };
  },

  computed: {
    // hasil pencarian: nomor DO atau NIM mengandung kata kunci
    hasil() {
      const kata = this.kataDicari.trim().toLowerCase();
      if (!kata) return [];
      return this.daftarDo.filter(
        (d) => d.nomorDO.toLowerCase().includes(kata) || String(d.nim).toLowerCase().includes(kata)
      );
    },
    sudahCari() {
      return this.kataDicari.trim() !== "";
    },
  },

  watch: {
    // Watcher 1: input dikosongkan -> hasil ikut dibersihkan
    kataCari(nilai) {
      if (nilai.trim() === "") this.kataDicari = "";
    },
    // Watcher 2: ada DO baru yang difokuskan dari tab Order -> langsung ditampilkan
    fokus: {
      immediate: true,
      handler(nomor) {
        if (nomor) {
          this.kataCari = nomor;
          this.kataDicari = nomor;
        }
      },
    },
  },

  methods: {
    cari() {
      this.kataDicari = this.kataCari;
    },
    resetCari() {
      this.kataCari = "";
      this.kataDicari = "";
    },
    // satu handler untuk semua tombol keyboard di kolom pencarian
    tekanTombol(e) {
      if (e.key === "Enter") this.cari();
      if (e.key === "Escape") this.resetCari();
    },
    lihat(nomorDO) {
      this.kataCari = nomorDO;
      this.kataDicari = nomorDO;
    },

    paketDari(kode) {
      return this.paket.find((p) => p.kode === kode) || null;
    },
    isiPaket(kode) {
      const p = this.paketDari(kode);
      if (!p) return [];
      return p.isi.map((k) => {
        const s = this.stok.find((x) => x.kode === k);
        return { kode: k, judul: s ? s.judul : "(tidak ada di stok)" };
      });
    },

    tambahProgress(nomorDO) {
      const teks = (this.progressBaru[nomorDO] || "").trim();
      if (!teks) {
        this.errorProgress = { ...this.errorProgress, [nomorDO]: "Keterangan wajib diisi." };
        return;
      }
      this.$emit("tambah-progress", {
        nomorDO,
        progress: { waktu: Filters.waktuLokal(), keterangan: teks }, // waktu lokal dari Date
      });
      this.progressBaru = { ...this.progressBaru, [nomorDO]: "" };
      this.errorProgress = { ...this.errorProgress, [nomorDO]: "" };
    },
  },
  template: "#tpl-tracking",
};
