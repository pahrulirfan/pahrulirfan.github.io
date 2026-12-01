// ============================================================
// order-form.js - Vue Component form pemesanan / tambah DO baru
// Diregistrasikan sebagai: <order-form>
// Fitur: form input DO baru, nomor DO otomatis, validasi, format tanggal
// Props: paket, ekspedisi, trackingCount (untuk generate nomor DO)
// Emits: created (memberi tahu parent bahwa DO baru telah dibuat)
// ============================================================

Vue.component('order-form', {
    template: '#tpl-order',

    filters: {
        // Format harga dengan prefix "Rp"
        formatHarga(value) {
            return 'Rp ' + Number(value).toLocaleString('id-ID');
        },
        // Format tanggal dari "YYYY-MM-DD" ke "DD Bulan YYYY"
        formatTanggal(value) {
            if (!value) return '-';
            var months = ['Januari','Februari','Maret','April','Mei','Juni',
                         'Juli','Agustus','September','Oktober','November','Desember'];
            var parts = value.split('-');
            return parseInt(parts[2]) + ' ' + months[parseInt(parts[1]) - 1] + ' ' + parts[0];
        }
    },

    props: {
        paket: { type: Array, default: function() { return []; } },
        ekspedisi: { type: Array, default: function() { return []; } },
        // Jumlah tracking yang ada untuk menghitung nomor urut DO berikutnya
        trackingCount: { type: Number, default: 0 }
    },

    data() {
        return {
            // Data form yang diisi pengguna
            form: {
                nim: '',
                nama: '',
                ekspedisi: '',    // kode ekspedisi yang dipilih (misal: "JNE")
                paketKode: '',    // kode paket yang dipilih
                tanggalKirim: this.getTodayDate()
            },
            formErrors: {},   // menyimpan pesan error per field
            submitted: false  // flag apakah form sudah pernah di-submit (untuk tampil sukses)
        };
    },

    computed: {
        // Nomor DO di-generate otomatis berdasarkan tahun berjalan dan urutan
        // Format: DO[TAHUN]-[SEQUENCE] contoh: DO2025-0001
        nomorDO() {
            var year = new Date().getFullYear();
            var seq = String(this.trackingCount + 1).padStart(4, '0');
            return 'DO' + year + '-' + seq;
        },

        // Mengambil detail paket yang sedang dipilih oleh pengguna
        selectedPaket() {
            if (!this.form.paketKode) return null;
            var kode = this.form.paketKode;
            return this.paket.find(function(p) { return p.kode === kode; }) || null;
        },

        // Total harga diambil langsung dari paket yang dipilih
        totalHarga() {
            return this.selectedPaket ? this.selectedPaket.harga : 0;
        },

        // Format tanggal untuk ditampilkan (Two-way binding: form.tanggalKirim → display)
        tanggalDisplay() {
            if (!this.form.tanggalKirim) return '-';
            var months = ['Januari','Februari','Maret','April','Mei','Juni',
                         'Juli','Agustus','September','Oktober','November','Desember'];
            var parts = this.form.tanggalKirim.split('-');
            return parseInt(parts[2]) + ' ' + months[parseInt(parts[1]) - 1] + ' ' + parts[0];
        }
    },

    watch: {
        // Watcher 4: Pantau perubahan pilihan paket
        // Jika paket yang dipilih tidak valid (tidak ada di list), reset pilihan
        'form.paketKode': function(newVal) {
            if (newVal) {
                var paketList = this.paket;
                var found = paketList.some(function(p) { return p.kode === newVal; });
                if (!found) {
                    this.form.paketKode = '';
                }
            }
        }
    },

    methods: {
        // Mendapatkan tanggal hari ini dalam format YYYY-MM-DD (untuk input[type="date"])
        getTodayDate() {
            var now = new Date();
            var y = now.getFullYear();
            var m = String(now.getMonth() + 1).padStart(2, '0');
            var d = String(now.getDate()).padStart(2, '0');
            return y + '-' + m + '-' + d;
        },

        // Validasi semua field form sebelum submit
        validate() {
            var errors = {};

            if (!this.form.nim.trim()) {
                errors.nim = 'NIM wajib diisi';
            } else if (!/^\d{6,12}$/.test(this.form.nim.trim())) {
                errors.nim = 'NIM harus berupa angka 6-12 digit';
            }

            if (!this.form.nama.trim()) {
                errors.nama = 'Nama wajib diisi';
            } else if (this.form.nama.trim().length < 3) {
                errors.nama = 'Nama minimal 3 karakter';
            }

            if (!this.form.ekspedisi) errors.ekspedisi = 'Ekspedisi wajib dipilih';
            if (!this.form.paketKode) errors.paketKode = 'Paket wajib dipilih';
            if (!this.form.tanggalKirim) errors.tanggalKirim = 'Tanggal kirim wajib diisi';

            this.formErrors = errors;
            return Object.keys(errors).length === 0;
        },

        // Submit form dan emit data DO baru ke parent
        // Juga dipicu oleh event keyboard Enter (v-on:keyup.enter)
        submit() {
            if (!this.validate()) return;

            // Buat timestamp waktu saat ini untuk perjalanan pertama
            var now = new Date();
            var pad = function(n) { return String(n).padStart(2, '0'); };
            var waktu = now.getFullYear() + '-' +
                        pad(now.getMonth() + 1) + '-' +
                        pad(now.getDate()) + ' ' +
                        pad(now.getHours()) + ':' +
                        pad(now.getMinutes()) + ':' +
                        pad(now.getSeconds());

            // Buat object DO baru dengan struktur yang sama seperti JSON (name-based key)
            var newDO = {};
            newDO[this.nomorDO] = {
                nim: this.form.nim.trim(),
                nama: this.form.nama.trim(),
                status: 'Dalam Perjalanan',
                ekspedisi: this.form.ekspedisi,
                tanggalKirim: this.form.tanggalKirim,
                paket: this.form.paketKode,
                total: this.totalHarga,
                perjalanan: [
                    {
                        waktu: waktu,
                        keterangan: 'DO dibuat dan diterima di loket pengiriman'
                    }
                ]
            };

            // Emit event 'created' ke parent beserta data DO baru
            this.$emit('created', newDO);

            // Reset form setelah berhasil submit
            this.resetForm();
            this.submitted = true;
            // Sembunyikan pesan sukses setelah 3 detik
            var vm = this;
            setTimeout(function() { vm.submitted = false; }, 3000);
        },

        // Reset semua field form ke kondisi awal
        resetForm() {
            this.form = {
                nim: '', nama: '', ekspedisi: '', paketKode: '',
                tanggalKirim: this.getTodayDate()
            };
            this.formErrors = {};
        }
    }
});
