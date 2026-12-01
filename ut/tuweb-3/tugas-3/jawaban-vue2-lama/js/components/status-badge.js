// ============================================================
// status-badge.js - Vue Component untuk badge status stok
// Diregistrasikan sebagai: <status-badge>
// Props: qty (jumlah stok saat ini), safety (batas aman stok)
// Menampilkan status berwarna: Aman (hijau), Menipis (orange), Kosong (merah)
// ============================================================

Vue.component('status-badge', {
    // Template diambil dari elemen <script type="text/x-template" id="tpl-badge"> di index.html
    template: '#tpl-badge',

    props: {
        qty: {
            type: Number,
            required: true
        },
        safety: {
            type: Number,
            required: true
        }
    },

    computed: {
        // Menentukan teks label status berdasarkan perbandingan qty dan safety
        statusLabel() {
            if (this.qty === 0) return 'Kosong';
            if (this.qty < this.safety) return 'Menipis';
            return 'Aman';
        },

        // Menentukan class Bootstrap badge berdasarkan status stok
        statusClass() {
            if (this.qty === 0) return 'bg-danger';
            if (this.qty < this.safety) return 'bg-warning text-dark';
            return 'bg-success';
        }
    }
});
