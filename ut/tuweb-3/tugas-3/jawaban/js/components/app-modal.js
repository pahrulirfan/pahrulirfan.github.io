/* app-modal.js - dialog konfirmasi: <app-modal>
   Props : show, judul, pesan, labelOk
   Emits : konfirmasi, batal
   Slot  : isi pesan (bila kosong dipakai prop pesan)
   Keyboard: Enter = konfirmasi, Esc = batal (aktif hanya saat modal tampil) */

window.AppModalComponent = {
  props: {
    show: { type: Boolean, default: false },
    judul: { type: String, default: "Konfirmasi" },
    pesan: { type: String, default: "" },
    labelOk: { type: String, default: "Ya, lanjutkan" },
  },
  emits: ["konfirmasi", "batal"],
  methods: {
    tekanTombol(e) {
      if (!this.show) return;
      if (e.key === "Escape") this.$emit("batal");
      if (e.key === "Enter") this.$emit("konfirmasi");
    },
  },
  // lifecycle hook: pasang listener saat komponen terpasang, lepas saat dihapus
  mounted() {
    window.addEventListener("keydown", this.tekanTombol);
  },
  beforeUnmount() {
    window.removeEventListener("keydown", this.tekanTombol);
  },
  template: "#tpl-app-modal",
};
