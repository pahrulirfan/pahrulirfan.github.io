// ============================================================
// app.js - Root Vue Instance (titik masuk utama aplikasi)
// Mengatur navigasi tab, state global, dan menangani event dari komponen
// Diinisialisasi setelah semua komponen didaftarkan (urutan script penting!)
// ============================================================

new Vue({
    // Mount ke elemen #app di index.html
    el: '#app',

    data: {
        // Navigasi tab: 'stok' | 'tracking' | 'order'
        tab: 'stok',

        // State global yang diisi dari JSON dan dibagikan ke semua komponen
        state: {
            stok: [],
            tracking: [],
            upbjjList: [],
            kategoriList: [],
            pengirimanList: [],
            paket: []
        },

        // Flag loading dan error saat mengambil data dari JSON
        loading: true,
        error: null
    },

    // created: lifecycle hook yang dipanggil saat Vue instance pertama kali dibuat
    // Digunakan untuk mengambil data JSON sebelum komponen di-render
    created() {
        ApiService.getData()
            .then(function(data) {
                // Isi state dengan data dari JSON
                this.state.stok           = data.stok || [];
                this.state.tracking       = data.tracking || [];
                this.state.upbjjList      = data.upbjjList || [];
                this.state.kategoriList   = data.kategoriList || [];
                this.state.pengirimanList = data.pengirimanList || [];
                this.state.paket          = data.paket || [];
                this.loading              = false;
            }.bind(this))
            .catch(function(err) {
                this.error   = 'Gagal memuat data: ' + err.message;
                this.loading = false;
            }.bind(this));
    },

    methods: {
        // -------------------- Handler Stok --------------------

        // Menambahkan bahan ajar baru ke array stok
        // Dipanggil saat komponen ba-stock-table emit 'add-item'
        handleAddItem(newItem) {
            this.state.stok.push(newItem);
        },

        // Memperbarui data bahan ajar yang sudah ada
        // Dipanggil saat komponen ba-stock-table emit 'update-item'
        handleUpdateItem(payload) {
            var kode = payload.kode;
            var updatedItem = payload.item;
            // Cari indeks berdasarkan kode (unik identifier)
            var idx = this.state.stok.findIndex(function(s) {
                return s.kode === kode;
            });
            if (idx !== -1) {
                // Vue.set memastikan reaktivitas terpicu saat mengganti elemen array
                Vue.set(this.state.stok, idx, updatedItem);
            }
        },

        // Menampilkan modal konfirmasi sebelum menghapus data
        // Dipanggil saat komponen ba-stock-table emit 'confirm-delete'
        confirmDeleteItem(payload) {
            var item = payload.item;
            var vm = this;
            this.$refs.modal.show(
                'Yakin ingin menghapus bahan ajar "' + item.judul + '" (' + item.kode + ')?',
                function() {
                    // Callback: hapus item jika pengguna menekan konfirmasi
                    var idx = vm.state.stok.findIndex(function(s) {
                        return s.kode === item.kode;
                    });
                    if (idx !== -1) {
                        vm.state.stok.splice(idx, 1);
                    }
                },
                'Konfirmasi Hapus Data'
            );
        },

        // -------------------- Handler Tracking / DO --------------------

        // Menambahkan DO baru ke array tracking
        // Dipanggil saat komponen order-form emit 'created'
        handleNewDO(newDO) {
            this.state.tracking.push(newDO);
            // Otomatis pindah ke tab tracking agar pengguna bisa lihat DO yang baru dibuat
            this.tab = 'tracking';
        },

        // Menambahkan progress perjalanan ke DO yang sudah ada
        // Dipanggil saat komponen do-tracking emit 'add-progress'
        handleAddProgress(payload) {
            var doNumber = payload.doNumber;
            var progress = payload.progress;

            // Cari object tracking yang memiliki key = nomor DO
            var trackingObj = this.state.tracking.find(function(t) {
                return t[doNumber] !== undefined;
            });

            if (trackingObj && trackingObj[doNumber]) {
                trackingObj[doNumber].perjalanan.push(progress);
            }
        }
    }
});
