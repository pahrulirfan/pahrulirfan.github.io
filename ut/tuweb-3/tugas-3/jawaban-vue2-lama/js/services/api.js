// ============================================================
// api.js - Service untuk mengambil data dari file JSON
// Menggunakan fetch API (berbasis Promise)
// Data di-cache agar tidak perlu fetch ulang setiap kali
// ============================================================

const ApiService = {
    // Menyimpan data yang sudah diambil agar tidak fetch berulang
    _cache: null,

    // Mengambil semua data dari dataBahanAjar.json
    getData() {
        // Jika sudah ada cache, langsung kembalikan tanpa fetch ulang
        if (this._cache) {
            return Promise.resolve(this._cache);
        }

        return fetch('./data/dataBahanAjar.json')
            .then(function(response) {
                if (!response.ok) {
                    throw new Error('Gagal mengambil data JSON: ' + response.status);
                }
                return response.json();
            })
            .then(function(data) {
                // Simpan ke cache setelah berhasil
                ApiService._cache = data;
                return data;
            });
    }
};
