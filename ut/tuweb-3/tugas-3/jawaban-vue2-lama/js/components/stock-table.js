// ============================================================
// stock-table.js - Vue Component tabel manajemen stok bahan ajar
// Diregistrasikan sebagai: <ba-stock-table>
// Fitur: tampil data, filter, sort, CRUD, tooltip catatan, status stok
// Props: items (array stok), upbjjList, kategoriList
// Emits: add-item, update-item, confirm-delete
// ============================================================

Vue.component('ba-stock-table', {
    template: '#tpl-stock',

    // Filter lokal komponen: untuk memformat tampilan teks (Indikator 7)
    filters: {
        // Menambahkan prefix "Rp" dan format angka ribuan gaya Indonesia
        formatHarga(value) {
            return 'Rp ' + Number(value).toLocaleString('id-ID');
        },
        // Menambahkan satuan "buah" setelah angka stok
        formatQty(value) {
            return value + ' buah';
        }
    },

    // Props yang diterima dari komponen parent (root Vue)
    props: {
        items: { type: Array, required: true },
        upbjjList: { type: Array, default: function() { return []; } },
        kategoriList: { type: Array, default: function() { return []; } }
    },

    data() {
        return {
            // --- State Filter ---
            filterUpbjj: '',       // filter berdasarkan UT-Daerah
            filterKategori: '',    // filter kategori (muncul setelah pilih upbjj - dependent)
            filterLowStock: false, // tampilkan hanya qty < safety
            filterZeroStock: false,// tampilkan hanya qty = 0

            // --- State Sort ---
            sortBy: '',       // field yang digunakan untuk sort: 'judul', 'qty', 'harga'
            sortAsc: true,    // true = ascending, false = descending

            // --- State Tooltip ---
            // Item yang sedang di-hover untuk menampilkan catatanHTML
            tooltipItem: null,

            // --- State Form Edit ---
            editingKode: null,  // kode item yang sedang diedit (null = tidak ada)
            editingItem: null,  // salinan data item yang sedang diedit
            editErrors: {},     // error validasi untuk form edit

            // --- State Form Tambah Baru ---
            showCreateForm: false,
            newItem: {
                kode: '', judul: '', kategori: '', upbjj: '',
                lokasiRak: '', harga: 0, qty: 0, safety: 0, catatanHTML: ''
            },
            createErrors: {}    // error validasi untuk form tambah baru
        };
    },

    computed: {
        // filteredItems: computed property untuk filter + sort data
        // Vue.js meng-cache hasilnya - tidak akan recompute kecuali dependensi berubah
        // Ini memenuhi syarat "tidak perlu recompute kembali" (Indikator 4)
        filteredItems() {
            var result = this.items.slice(); // salin array agar tidak mengubah aslinya

            // Filter berdasarkan UT-Daerah
            if (this.filterUpbjj) {
                result = result.filter(function(item) {
                    return item.upbjj === this.filterUpbjj;
                }, this);
            }

            // Filter Kategori hanya aktif jika sudah memilih UT-Daerah (dependent options)
            if (this.filterUpbjj && this.filterKategori) {
                result = result.filter(function(item) {
                    return item.kategori === this.filterKategori;
                }, this);
            }

            // Filter stok menipis: qty < safety (untuk pengingat re-order)
            if (this.filterLowStock) {
                result = result.filter(function(item) {
                    return item.qty < item.safety;
                });
            }

            // Filter stok kosong: qty = 0
            if (this.filterZeroStock) {
                result = result.filter(function(item) {
                    return item.qty === 0;
                });
            }

            // Sort data berdasarkan field yang dipilih
            if (this.sortBy) {
                var sortField = this.sortBy;
                var sortAsc = this.sortAsc;
                result.sort(function(a, b) {
                    var valA = a[sortField];
                    var valB = b[sortField];
                    // Untuk field teks gunakan localeCompare
                    if (typeof valA === 'string') {
                        valA = valA.toLowerCase();
                        valB = valB.toLowerCase();
                        return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
                    }
                    // Untuk angka (qty, harga) gunakan selisih
                    return sortAsc ? valA - valB : valB - valA;
                });
            }

            return result;
        },

        // Kategori yang tersedia berdasarkan UT-Daerah yang dipilih
        // Digunakan untuk dropdown kategori (dependent options)
        availableKategori() {
            if (!this.filterUpbjj) return [];
            var upbjj = this.filterUpbjj;
            var seen = {};
            var list = [];
            this.items.forEach(function(item) {
                if (item.upbjj === upbjj && !seen[item.kategori]) {
                    seen[item.kategori] = true;
                    list.push(item.kategori);
                }
            });
            return list;
        }
    },

    watch: {
        // Watcher 1: Reset filter Kategori setiap kali pilihan UT-Daerah berubah
        // Ini implementasi dependent options - kategori bergantung pada upbjj yang dipilih
        filterUpbjj(newVal) {
            this.filterKategori = ''; // reset kategori saat upbjj berganti
        },

        // Watcher 2: Pantau perubahan editingItem untuk validasi real-time saat mengedit
        // deep: true agar mendeteksi perubahan di dalam object (bukan hanya referensi)
        editingItem: {
            deep: true,
            handler(newVal) {
                if (newVal !== null) {
                    // Validasi berjalan otomatis setiap ada perubahan pada form edit
                    this.validateEditForm(newVal);
                }
            }
        }
    },

    methods: {
        // -------------------- Validasi --------------------

        // Validasi form tambah data baru
        validateCreateForm() {
            var errors = {};
            if (!this.newItem.kode.trim()) errors.kode = 'Kode wajib diisi';
            if (!this.newItem.judul.trim()) errors.judul = 'Judul wajib diisi';
            if (!this.newItem.kategori) errors.kategori = 'Kategori wajib dipilih';
            if (!this.newItem.upbjj) errors.upbjj = 'UT-Daerah wajib dipilih';
            if (!this.newItem.lokasiRak.trim()) errors.lokasiRak = 'Lokasi Rak wajib diisi';
            if (isNaN(this.newItem.harga) || Number(this.newItem.harga) < 0)
                errors.harga = 'Harga tidak valid';
            if (isNaN(this.newItem.qty) || Number(this.newItem.qty) < 0)
                errors.qty = 'Qty tidak valid';
            if (isNaN(this.newItem.safety) || Number(this.newItem.safety) < 0)
                errors.safety = 'Safety tidak valid';

            // Cek duplikat kode
            var kode = this.newItem.kode.trim().toUpperCase();
            var duplicate = this.items.some(function(i) {
                return i.kode.toUpperCase() === kode;
            });
            if (duplicate) errors.kode = 'Kode sudah ada';

            this.createErrors = errors;
            return Object.keys(errors).length === 0;
        },

        // Validasi form edit
        validateEditForm(item) {
            var errors = {};
            if (!item.judul || !item.judul.trim()) errors.judul = 'Judul wajib diisi';
            if (!item.kategori) errors.kategori = 'Kategori wajib dipilih';
            if (!item.upbjj) errors.upbjj = 'UT-Daerah wajib dipilih';
            if (!item.lokasiRak || !item.lokasiRak.trim()) errors.lokasiRak = 'Lokasi Rak wajib diisi';
            if (isNaN(item.harga) || Number(item.harga) < 0) errors.harga = 'Harga tidak valid';
            if (isNaN(item.qty) || Number(item.qty) < 0) errors.qty = 'Qty tidak valid';
            if (isNaN(item.safety) || Number(item.safety) < 0) errors.safety = 'Safety tidak valid';
            this.editErrors = errors;
            return Object.keys(errors).length === 0;
        },

        // -------------------- CRUD --------------------

        // Mulai mode edit untuk item tertentu (berdasarkan kode unik)
        startEdit(item) {
            this.editingKode = item.kode;
            // Buat salinan agar perubahan tidak langsung mengubah data asli sebelum disimpan
            this.editingItem = Object.assign({}, item);
            this.editErrors = {};
        },

        // Batalkan mode edit tanpa menyimpan perubahan
        cancelEdit() {
            this.editingKode = null;
            this.editingItem = null;
            this.editErrors = {};
        },

        // Simpan perubahan edit (juga dipicu oleh event keyboard Enter)
        saveEdit() {
            if (!this.validateEditForm(this.editingItem)) return;
            // Pastikan tipe data angka sudah benar
            var saved = Object.assign({}, this.editingItem, {
                harga: Number(this.editingItem.harga),
                qty: Number(this.editingItem.qty),
                safety: Number(this.editingItem.safety)
            });
            // Emit event ke parent untuk melakukan update pada data asli
            this.$emit('update-item', { kode: this.editingKode, item: saved });
            this.cancelEdit();
        },

        // Simpan data bahan ajar baru (juga dipicu oleh event keyboard Enter)
        saveNewItem() {
            if (!this.validateCreateForm()) return;
            var saved = Object.assign({}, this.newItem, {
                kode: this.newItem.kode.trim().toUpperCase(),
                harga: Number(this.newItem.harga),
                qty: Number(this.newItem.qty),
                safety: Number(this.newItem.safety)
            });
            // Emit event ke parent untuk menambahkan item baru ke array
            this.$emit('add-item', saved);
            // Reset form setelah berhasil disimpan
            this.newItem = {
                kode: '', judul: '', kategori: '', upbjj: '',
                lokasiRak: '', harga: 0, qty: 0, safety: 0, catatanHTML: ''
            };
            this.createErrors = {};
            this.showCreateForm = false;
        },

        // Meminta konfirmasi penghapusan ke parent (parent yang menampilkan modal)
        requestDelete(item) {
            this.$emit('confirm-delete', { item: item });
        },

        // -------------------- Filter & Sort --------------------

        // Mengatur kolom sort; jika kolom sama, balik arah (asc/desc)
        setSort(field) {
            if (this.sortBy === field) {
                this.sortAsc = !this.sortAsc;
            } else {
                this.sortBy = field;
                this.sortAsc = true;
            }
        },

        // Mendapatkan simbol arah sort untuk header tabel
        sortIcon(field) {
            if (this.sortBy !== field) return '';
            return this.sortAsc ? ' [A-Z]' : ' [Z-A]';
        },

        // Reset semua filter dan sort ke kondisi awal
        resetFilters() {
            this.filterUpbjj = '';
            this.filterKategori = '';
            this.filterLowStock = false;
            this.filterZeroStock = false;
            this.sortBy = '';
            this.sortAsc = true;
        },

        // -------------------- Tooltip --------------------

        // Tampilkan tooltip catatanHTML saat mouse masuk ke kolom Status
        showTooltip(item) {
            this.tooltipItem = item;
        },

        // Sembunyikan tooltip saat mouse keluar dari kolom Status
        hideTooltip() {
            this.tooltipItem = null;
        },

        // -------------------- Helper --------------------

        // Mengecek apakah sebuah item sedang dalam mode edit
        isEditing(item) {
            return this.editingKode === item.kode;
        },

        // Menentukan status dan class CSS untuk tampilan status stok
        getStatus(item) {
            if (item.qty === 0) return { label: 'Kosong', cls: 'status-danger' };
            if (item.qty < item.safety) return { label: 'Menipis', cls: 'status-warning' };
            return { label: 'Aman', cls: 'status-success' };
        }
    }
});
