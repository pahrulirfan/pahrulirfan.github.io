// ============================================================
// do-tracking.js - Vue Component halaman tracking Delivery Order
// Diregistrasikan sebagai: <do-tracking>
// Fitur: pencarian DO, tampil riwayat perjalanan, tambah progress
// Props: tracking (array DO), pengirimanList, paket
// Emits: add-progress
// ============================================================

Vue.component('do-tracking', {
    template: '#tpl-tracking',

    filters: {
        // Format harga dengan prefix "Rp" dan pemisah ribuan
        formatHarga(value) {
            return 'Rp ' + Number(value).toLocaleString('id-ID');
        },
        // Format tanggal dari "YYYY-MM-DD" menjadi "DD Bulan YYYY" (contoh: 25 Agustus 2025)
        formatTanggal(value) {
            if (!value) return '-';
            var months = ['Januari','Februari','Maret','April','Mei','Juni',
                         'Juli','Agustus','September','Oktober','November','Desember'];
            var parts = value.split('-');
            return parseInt(parts[2]) + ' ' + months[parseInt(parts[1]) - 1] + ' ' + parts[0];
        }
    },

    props: {
        tracking: { type: Array, default: function() { return []; } },
        pengirimanList: { type: Array, default: function() { return []; } },
        paket: { type: Array, default: function() { return []; } }
    },

    data() {
        return {
            // --- State Pencarian ---
            searchQuery: '',       // kata kunci pencarian (nomor DO atau NIM)
            searchResult: null,    // data DO yang ditemukan
            searchKey: null,       // nomor DO dari hasil pencarian
            searchNotFound: false, // flag jika pencarian tidak menemukan hasil

            // --- State Form Tambah Progress ---
            showProgressForm: false,
            progressKeterangan: '',
            progressError: ''
        };
    },

    computed: {
        // Mengubah struktur tracking (array of objects dengan key DO)
        // menjadi array flat yang lebih mudah ditampilkan dengan v-for
        // Contoh input: [{"DO2025-0001": {...}}, {"DO2025-0002": {...}}]
        // Contoh output: [{doNumber: "DO2025-0001", ...data}, ...]
        trackingList() {
            var list = [];
            this.tracking.forEach(function(trackingObj) {
                // Ambil key pertama (nomor DO) dari setiap object dalam array
                var doNumber = Object.keys(trackingObj)[0];
                var data = trackingObj[doNumber];
                list.push(Object.assign({ doNumber: doNumber }, data));
            });
            return list;
        }
    },

    watch: {
        // Watcher 3: Pantau searchQuery - bersihkan hasil jika input dikosongkan
        // Ini menghindari hasil lama masih tampil setelah pengguna hapus query
        searchQuery(newVal) {
            if (!newVal || !newVal.trim()) {
                this.searchResult = null;
                this.searchKey = null;
                this.searchNotFound = false;
            }
        }
    },

    methods: {
        // Melakukan pencarian DO berdasarkan nomor DO atau NIM
        // Dipanggil saat Enter ditekan atau tombol Cari diklik
        doSearch() {
            var query = this.searchQuery.trim().toLowerCase();
            if (!query) return;

            this.searchResult = null;
            this.searchKey = null;
            this.searchNotFound = false;

            // Iterasi tracking menggunakan name-based index (v-for pada object key)
            // Setiap elemen array adalah object dengan nomor DO sebagai key
            for (var i = 0; i < this.tracking.length; i++) {
                var trackingObj = this.tracking[i];
                var doNumber = Object.keys(trackingObj)[0]; // ambil nomor DO (key)
                var data = trackingObj[doNumber];

                // Cocokkan dengan nomor DO atau NIM
                if (doNumber.toLowerCase().indexOf(query) !== -1 ||
                    data.nim.indexOf(query) !== -1) {
                    this.searchResult = data;
                    this.searchKey = doNumber;
                    return;
                }
            }

            this.searchNotFound = true;
        },

        // Membersihkan hasil pencarian (dipicu tombol Esc pada keyboard)
        clearSearch() {
            this.searchQuery = '';
            this.searchResult = null;
            this.searchKey = null;
            this.searchNotFound = false;
            this.showProgressForm = false;
        },

        // Mendapatkan nama paket dari kode paket
        getPaketNama(kode) {
            var found = this.paket.find(function(p) { return p.kode === kode; });
            return found ? found.nama : kode;
        },

        // Menambahkan progress perjalanan ke DO yang ditemukan
        // Waktu diambil dari Date lokal secara otomatis
        addProgress() {
            if (!this.progressKeterangan.trim()) {
                this.progressError = 'Keterangan wajib diisi';
                return;
            }
            if (!this.searchKey) return;

            var now = new Date();
            var pad = function(n) { return String(n).padStart(2, '0'); };
            var waktu = now.getFullYear() + '-' +
                        pad(now.getMonth() + 1) + '-' +
                        pad(now.getDate()) + ' ' +
                        pad(now.getHours()) + ':' +
                        pad(now.getMinutes()) + ':' +
                        pad(now.getSeconds());

            // Emit event ke parent (root Vue) dengan data progress baru.
            // searchResult adalah referensi ke object yang sama di state parent,
            // sehingga Vue langsung reaktif - tidak perlu push lokal lagi (menghindari duplikasi).
            this.$emit('add-progress', {
                doNumber: this.searchKey,
                progress: {
                    waktu: waktu,
                    keterangan: this.progressKeterangan.trim()
                }
            });

            this.progressKeterangan = '';
            this.progressError = '';
            this.showProgressForm = false;
        }
    }
});
