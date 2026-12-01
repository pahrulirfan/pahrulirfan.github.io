// Jalankan dengan: node 02-dasar-javascript.js  (atau tempel di Console browser)
let nama = "Siti";
let nilai = 85;

function cekKelulusan(nilai) {
    if (nilai >= 60) {
        return "Lulus";
    }

    return "Tidak Lulus";
}

console.log(cekKelulusan(nilai));
