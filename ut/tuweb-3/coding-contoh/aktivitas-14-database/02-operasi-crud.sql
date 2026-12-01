-- Ambil semua mahasiswa
SELECT * FROM mahasiswa;

-- Ambil mahasiswa dari prodi tertentu, diurutkan nama
SELECT nim, nama, semester
FROM mahasiswa
WHERE prodi = 'Informatika'
ORDER BY nama ASC;

-- Tambah mahasiswa baru
INSERT INTO mahasiswa (nim, nama, prodi, semester)
VALUES ('A004', 'Dian Rahayu', 'Informatika', 1);

-- Perbarui semester mahasiswa dengan id = 1
UPDATE mahasiswa
SET semester = 6
WHERE id = 1;

-- Hapus mahasiswa dengan nim tertentu
DELETE FROM mahasiswa
WHERE nim = 'A002';
