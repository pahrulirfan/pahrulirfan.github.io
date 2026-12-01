// ============================================================
// app-modal.js - Vue Component untuk modal konfirmasi
// Diregistrasikan sebagai: <app-modal>
// Digunakan untuk konfirmasi sebelum menghapus data
// Parent memanggil this.$refs.modal.show(...) untuk menampilkan
// ============================================================

Vue.component('app-modal', {
    template: '#tpl-modal',

    data() {
        return {
            // Mengontrol tampilan modal
            visible: false,
            title: 'Konfirmasi',
            message: '',
            // Fungsi callback yang dipanggil saat pengguna menekan "Ya, Hapus"
            onConfirm: null
        };
    },

    methods: {
        // Menampilkan modal dengan pesan dan fungsi callback konfirmasi
        // Dipanggil dari parent: this.$refs.modal.show(pesan, fungsiCallback, judul)
        show(message, onConfirm, title) {
            this.message = message;
            this.onConfirm = onConfirm;
            this.title = title || 'Konfirmasi';
            this.visible = true;
        },

        // Menyembunyikan modal dan membersihkan state
        hide() {
            this.visible = false;
            this.onConfirm = null;
        },

        // Dipanggil saat pengguna mengklik tombol konfirmasi
        confirm() {
            if (typeof this.onConfirm === 'function') {
                this.onConfirm();
            }
            this.hide();
        }
    }
});
