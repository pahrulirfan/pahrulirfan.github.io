/* status-badge.js - komponen kecil yang bisa dipakai ulang: <status-badge>
   Props : qty, safety
   Hasil : badge Aman / Menipis / Kosong beserta ikonnya */

window.StatusBadgeComponent = {
  props: {
    qty: { type: Number, required: true },
    safety: { type: Number, required: true },
  },
  computed: {
    status() {
      if (this.qty === 0) return { label: "Kosong", kelas: "badge-kosong", ikon: "fa-circle-xmark" };
      if (this.qty < this.safety) return { label: "Menipis", kelas: "badge-menipis", ikon: "fa-triangle-exclamation" };
      return { label: "Aman", kelas: "badge-aman", ikon: "fa-circle-check" };
    },
  },
  template: "#tpl-status-badge",
};
