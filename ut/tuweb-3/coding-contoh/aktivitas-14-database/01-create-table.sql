-- Membuat database baru
CREATE DATABASE kampus;

-- Menggunakan database tersebut
USE kampus;

-- Membuat tabel mahasiswa
CREATE TABLE mahasiswa (
    id       INT          PRIMARY KEY AUTO_INCREMENT,
    nim      VARCHAR(10)  NOT NULL UNIQUE,
    nama     VARCHAR(100) NOT NULL,
    prodi    VARCHAR(50),
    semester INT          DEFAULT 1
);

-- Membuat tabel nilai (berelasi dengan tabel mahasiswa)
CREATE TABLE nilai (
    id           INT PRIMARY KEY AUTO_INCREMENT,
    mahasiswa_id INT,
    mata_kuliah  VARCHAR(100),
    skor         DECIMAL(5,2),
    FOREIGN KEY (mahasiswa_id) REFERENCES mahasiswa(id)
);
