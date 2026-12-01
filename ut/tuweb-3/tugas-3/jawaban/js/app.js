/* app.js - root aplikasi: state global, navigasi tab, dan registrasi komponen
   Urutan: muat template (fetch) -> buat app -> daftarkan komponen -> mount. */

const { createApp } = Vue;

// nama file template -> id template yang dipakai komponen (template: "#tpl-...")
const DAFTAR_TEMPLATE = {
  "status-badge": "tpl-status-badge",
  "app-modal": "tpl-app-modal",
  "stock-table": "tpl-stock",
  "do-tracking": "tpl-tracking",
  "order-form": "tpl-order",
};

// Memuat semua file templates/*.html lalu menyisipkannya ke <body> sebagai
// <script type="text/x-template" id="tpl-..."> agar bisa dirujuk komponen lewat id.
async function muatTemplate() {
  const nama = Object.keys(DAFTAR_TEMPLATE);
  const isi = await Promise.all(nama.map((n) => ApiService.getTemplate(n)));
  nama.forEach((n, i) => {
    const el = document.createElement("script");
    el.type = "text/x-template";
    el.id = DAFTAR_TEMPLATE[n];
    el.textContent = isi[i];
    document.body.appendChild(el);
  });
}

function buatApp() {
  const app = createApp({
    data() {
      return {
        tab: "stok", // 'stok' | 'tracking' | 'order' (routing sederhana tanpa Vue Router)
        sedangMemuat: true,
        error: "",
        fokusDO: "", // nomor DO yang baru dibuat -> langsung ditampilkan di tab tracking
        state: { stok: [], tracking: [], upbjjList: [], kategoriList: [], pengirimanList: [], paket: [] },
      };
    },

    computed: {
      jumlahReorder() {
        return this.state.stok.filter((b) => b.qty < b.safety || b.qty === 0).length;
      },
    },

    watch: {
      // jumlah stok yang perlu re-order ditampilkan di judul tab browser
      jumlahReorder: {
        immediate: true,
        handler(n) {
          document.title = (n > 0 ? "(" + n + ") " : "") + "SITTA - Bahan Ajar UT";
        },
      },
    },

    async mounted() {
      try {
        const data = await ApiService.getData();
        // salinan, agar cache JSON tidak ikut berubah saat CRUD
        this.state = JSON.parse(JSON.stringify(data));
      } catch (err) {
        this.error = err.message + ". Jalankan lewat Live Server atau server lokal.";
      } finally {
        this.sedangMemuat = false;
      }
    },

    methods: {
      // ---- stok (dipicu emit dari <ba-stock-table>) ----
      tambahStok(item) {
        this.state.stok.push(item);
      },
      ubahStok(item) {
        const i = this.state.stok.findIndex((b) => b.kode === item.kode);
        if (i !== -1) this.state.stok.splice(i, 1, item);
      },
      hapusStok(kode) {
        this.state.stok = this.state.stok.filter((b) => b.kode !== kode);
      },

      // ---- delivery order (dipicu emit dari <order-form> dan <do-tracking>) ----
      tambahDO(record) {
        this.state.tracking.push(record);
        this.fokusDO = record.nomorDO;
        this.tab = "tracking";
      },
      tambahProgress({ nomorDO, progress }) {
        const d = this.state.tracking.find((x) => x.nomorDO === nomorDO);
        if (d) d.perjalanan.push(progress);
      },

      pindahTab(nama) {
        this.tab = nama;
        if (nama !== "tracking") this.fokusDO = "";
      },
    },
  });

  // "filter" untuk formatting teks, tersedia di semua template sebagai $filters
  app.config.globalProperties.$filters = Filters;

  // semua komponen didaftarkan SEBELUM mount
  app.component("status-badge", window.StatusBadgeComponent);
  app.component("app-modal", window.AppModalComponent);
  app.component("ba-stock-table", window.StockTableComponent);
  app.component("do-tracking", window.DoTrackingComponent);
  app.component("order-form", window.OrderFormComponent);

  return app;
}

muatTemplate()
  .then(() => buatApp().mount("#app"))
  .catch((err) => {
    document.getElementById("app").innerHTML =
      '<div class="alert alert-danger m-4">' + err.message + ". Jalankan lewat Live Server atau server lokal.</div>";
  });
