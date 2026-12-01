/* SITTA - script.js
   Satu file JavaScript untuk semua halaman.
   Halaman yang sedang dibuka dikenali dari <body data-page="...">.
   Data dummy (dataPengguna, dataBahanAjar, dataTracking) ada di data.js. */

/* =====================================================
   1. HELPER UMUM
   ===================================================== */

const KUNCI_SESI = "sitta_user"; // sessionStorage: pengguna yang sedang login
const KUNCI_PENGGUNA_BARU = "sitta_pengguna_baru"; // localStorage: hasil "Daftar"
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function $(id) {
  return document.getElementById(id);
}

// Membuat elemen DOM; teks dipasang lewat textContent supaya aman dari injeksi HTML
function el(tag, kelas, teks) {
  const node = document.createElement(tag);
  if (kelas) node.className = kelas;
  if (teks !== undefined) node.textContent = teks;
  return node;
}

function bacaJSON(penyimpanan, kunci, cadangan) {
  try {
    return JSON.parse(penyimpanan.getItem(kunci)) || cadangan;
  } catch (e) {
    return cadangan;
  }
}

function semuaPengguna() {
  return dataPengguna.concat(bacaJSON(localStorage, KUNCI_PENGGUNA_BARU, []));
}

// Menandai input salah (Bootstrap .is-invalid) dan mengisi pesan .invalid-feedback
function setError(input, pesan) {
  input.classList.add("is-invalid");
  const umpanBalik = input.parentElement.querySelector(".invalid-feedback");
  if (umpanBalik) umpanBalik.textContent = pesan;
}

function bersihkanError(form) {
  form.querySelectorAll(".is-invalid").forEach((input) => input.classList.remove("is-invalid"));
}

// Menampilkan alert Bootstrap di dalam elemen penampung
function tampilkanNotif(penampung, jenis, pesan) {
  const kotak = el("div", `alert alert-${jenis} alert-dismissible fade show`, pesan);
  kotak.setAttribute("role", "alert");
  const tutup = el("button", "btn-close");
  tutup.type = "button";
  tutup.setAttribute("data-bs-dismiss", "alert");
  tutup.setAttribute("aria-label", "Tutup");
  kotak.appendChild(tutup);
  penampung.replaceChildren(kotak);
}

function tutupModal(idModal) {
  bootstrap.Modal.getInstance($(idModal)).hide();
}

/* =====================================================
   2. SESI LOGIN
   ===================================================== */

function ambilSesi() {
  return bacaJSON(sessionStorage, KUNCI_SESI, null);
}

// Halaman selain login hanya boleh dibuka bila sudah login
function wajibLogin() {
  const user = ambilSesi();
  if (!user) {
    window.location.replace("index.html");
    return null;
  }
  return user;
}

// Isi nama pengguna di navbar + pasang tombol keluar + menu yang belum tersedia
function initNavbar(user) {
  const nama = $("namaUser");
  if (nama) nama.textContent = user.nama;

  document.querySelectorAll(".btn-logout").forEach((tombol) => {
    tombol.addEventListener("click", () => {
      sessionStorage.removeItem(KUNCI_SESI);
      window.location.href = "index.html";
    });
  });

  document.querySelectorAll("[data-belum]").forEach((tautan) => {
    tautan.addEventListener("click", (e) => {
      e.preventDefault();
      alert(`Menu "${tautan.dataset.belum}" belum tersedia pada Tugas Praktik 1.`);
    });
  });
}

/* =====================================================
   3. HALAMAN LOGIN (index.html)
   ===================================================== */

function initLogin() {
  const form = $("formLogin");
  const notif = $("notifLogin");

  // --- Login ---
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    bersihkanError(form);

    const inputEmail = $("loginEmail");
    const inputPassword = $("loginPassword");
    const email = inputEmail.value.trim().toLowerCase();
    const password = inputPassword.value;
    let valid = true;

    if (!email) {
      setError(inputEmail, "Email wajib diisi.");
      valid = false;
    } else if (!POLA_EMAIL.test(email)) {
      setError(inputEmail, "Format email tidak valid.");
      valid = false;
    }
    if (!password) {
      setError(inputPassword, "Password wajib diisi.");
      valid = false;
    }
    if (!valid) return;

    const user = semuaPengguna().find((u) => u.email.toLowerCase() === email && u.password === password);
    if (!user) {
      alert("email/password yang anda masukkan salah");
      return;
    }

    const { password: _abaikan, ...tanpaPassword } = user; // password tidak ikut disimpan di sesi
    sessionStorage.setItem(KUNCI_SESI, JSON.stringify(tanpaPassword));
    window.location.href = "dashboard.html";
  });

  // --- Modal Lupa Password ---
  const formLupa = $("formLupa");
  formLupa.addEventListener("submit", (e) => {
    e.preventDefault();
    bersihkanError(formLupa);

    const inputEmail = $("lupaEmail");
    const email = inputEmail.value.trim().toLowerCase();

    if (!POLA_EMAIL.test(email)) {
      setError(inputEmail, "Masukkan email yang valid.");
      return;
    }
    if (!semuaPengguna().some((u) => u.email.toLowerCase() === email)) {
      setError(inputEmail, "Email tidak terdaftar.");
      return;
    }

    formLupa.reset();
    tutupModal("modalLupa");
    tampilkanNotif(notif, "info", `Tautan reset password telah dikirim ke ${email} (simulasi).`);
  });

  // --- Modal Daftar ---
  const formDaftar = $("formDaftar");
  formDaftar.addEventListener("submit", (e) => {
    e.preventDefault();
    bersihkanError(formDaftar);

    const inputNama = $("daftarNama");
    const inputEmail = $("daftarEmail");
    const inputPassword = $("daftarPassword");
    const inputUlang = $("daftarUlang");
    const nama = inputNama.value.trim();
    const email = inputEmail.value.trim().toLowerCase();
    let valid = true;

    if (!nama) {
      setError(inputNama, "Nama lengkap wajib diisi.");
      valid = false;
    }
    if (!POLA_EMAIL.test(email)) {
      setError(inputEmail, "Masukkan email yang valid.");
      valid = false;
    } else if (semuaPengguna().some((u) => u.email.toLowerCase() === email)) {
      setError(inputEmail, "Email sudah terdaftar.");
      valid = false;
    }
    if (inputPassword.value.length < 6) {
      setError(inputPassword, "Password minimal 6 karakter.");
      valid = false;
    }
    if (inputUlang.value !== inputPassword.value) {
      setError(inputUlang, "Konfirmasi password tidak sama.");
      valid = false;
    }
    if (!valid) return;

    const baru = bacaJSON(localStorage, KUNCI_PENGGUNA_BARU, []);
    baru.push({
      id: dataPengguna.length + baru.length + 1,
      nama: nama,
      email: email,
      password: inputPassword.value,
      role: "Pengguna",
      lokasi: "-",
    });
    localStorage.setItem(KUNCI_PENGGUNA_BARU, JSON.stringify(baru));

    formDaftar.reset();
    tutupModal("modalDaftar");
    $("loginEmail").value = email;
    tampilkanNotif(notif, "success", "Pendaftaran berhasil. Silakan login dengan akun Anda.");
  });
}

/* =====================================================
   4. HALAMAN DASHBOARD (dashboard.html)
   ===================================================== */

// Greeting berdasarkan jam lokal
function sapaan(jam) {
  if (jam >= 4 && jam < 11) return "pagi";
  if (jam >= 11 && jam < 15) return "siang";
  if (jam >= 15 && jam < 18) return "sore";
  return "malam";
}

function initDashboard(user) {
  const teksSapaan = $("teksSapaan");
  const teksWaktu = $("teksWaktu");

  function perbaruiWaktu() {
    const sekarang = new Date(); // local time perangkat
    teksSapaan.textContent = `Selamat ${sapaan(sekarang.getHours())}, ${user.nama}`;
    teksWaktu.textContent = sekarang.toLocaleString("id-ID", { dateStyle: "full", timeStyle: "medium" });
  }
  perbaruiWaktu();
  setInterval(perbaruiWaktu, 1000);

  const info = user.lokasi && user.lokasi !== "-" ? `${user.role} · ${user.lokasi}` : user.role;
  $("infoPengguna").textContent = info;

  // Ringkasan dari data dummy
  $("ringkasJudul").textContent = dataBahanAjar.length;
  $("ringkasStok").textContent = dataBahanAjar.reduce((total, item) => total + item.stok, 0);
  $("ringkasDO").textContent = Object.keys(dataTracking).length;
}

/* =====================================================
   5. HALAMAN TRACKING (tracking.html)
   ===================================================== */

// Status pengiriman -> persentase progress bar
const PROGRES_STATUS = {
  Diproses: 15,
  Dikirim: 40,
  "Dalam Perjalanan": 70,
  Diterima: 100,
  Selesai: 100,
};

// Mencari judul bahan ajar dari kode paket (kodeLokasi)
function namaPaket(kode) {
  const item = dataBahanAjar.find((b) => b.kodeLokasi === kode);
  return item ? `${item.namaBarang} (${item.kodeBarang})` : kode;
}

function buatBaris(label, nilai) {
  const baris = el("div", "row py-1 border-bottom");
  baris.append(el("div", "col-sm-4 text-muted", label), el("div", "col-sm-8 fw-semibold", nilai));
  return baris;
}

function renderTracking(nomor, data) {
  const kartu = el("div", "card shadow-sm");

  // Header: nama mahasiswa + nomor DO + status
  const header = el("div", "card-header hasil-header p-3");
  header.append(
    el("div", "fs-5 fw-bold", data.nama),
    el("div", "", `No. DO ${nomor}`),
    el("span", "badge text-bg-warning mt-2", data.status)
  );

  const badan = el("div", "card-body");

  // Progress bar status pengiriman (lebar diatur inline karena nilainya dinamis)
  const persen = PROGRES_STATUS[data.status] ?? 10;
  const progress = el("div", "progress mb-4");
  const bar = el("div", "progress-bar progress-bar-striped bg-success", `${persen}%`);
  bar.style.width = `${persen}%`;
  bar.setAttribute("role", "progressbar");
  progress.appendChild(bar);

  // Detail ekspedisi
  const detail = el("div", "mb-4");
  detail.append(
    buatBaris("Ekspedisi", data.ekspedisi),
    buatBaris("Tanggal Kirim", data.tanggalKirim),
    buatBaris("Jenis Paket", namaPaket(data.paket)),
    buatBaris("Total Pembayaran", data.total)
  );

  // Timeline perjalanan paket: terbaru di atas
  const timeline = el("ul", "timeline");
  [...data.perjalanan].reverse().forEach((langkah) => {
    const li = el("li");
    li.append(el("div", "fw-semibold", langkah.keterangan), el("small", "text-muted", langkah.waktu));
    timeline.appendChild(li);
  });

  badan.append(progress, detail, el("h2", "h6 fw-bold mb-3", "Perjalanan Paket"), timeline);
  kartu.append(header, badan);
  return kartu;
}

function initTracking() {
  const form = $("formTracking");
  const hasil = $("hasilTracking");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    bersihkanError(form);
    hasil.replaceChildren();

    const input = $("nomorDO");
    const nomor = input.value.trim();

    if (!nomor) {
      setError(input, "Nomor Delivery Order wajib diisi.");
      return;
    }

    const data = dataTracking[nomor];
    if (!data) {
      tampilkanNotif(hasil, "warning", `Nomor DO ${nomor} tidak ditemukan.`);
      return;
    }
    hasil.appendChild(renderTracking(nomor, data));
  });
}

/* =====================================================
   6. HALAMAN STOK (stok.html)
   ===================================================== */

function buatBarisStok(item, nomor) {
  const tr = el("tr");

  const tdCover = el("td");
  if (item.cover) {
    const gambar = el("img", "cover-thumb");
    gambar.src = item.cover;
    gambar.alt = `Sampul ${item.namaBarang}`;
    tdCover.appendChild(gambar);
  } else {
    const kosong = el("span", "cover-kosong");
    kosong.appendChild(el("i", "fa-solid fa-book"));
    tdCover.appendChild(kosong);
  }

  const tdStok = el("td", "text-end");
  tdStok.appendChild(el("span", `badge ${item.stok < 200 ? "text-bg-warning" : "text-bg-success"}`, item.stok));

  tr.append(
    el("td", "", nomor),
    tdCover,
    el("td", "", item.kodeLokasi),
    el("td", "", item.kodeBarang),
    el("td", "fw-semibold", item.namaBarang),
    el("td", "", item.jenisBarang),
    el("td", "", item.edisi),
    tdStok
  );
  return tr;
}

function initStok() {
  const tbody = $("tbodyStok");
  const form = $("formStok");
  const notif = $("notifStok");

  function perbaruiTotal() {
    $("totalJudul").textContent = dataBahanAjar.length;
    $("totalStok").textContent = dataBahanAjar.reduce((total, item) => total + item.stok, 0);
  }

  // Tampilkan seluruh data dummy dari data.js
  dataBahanAjar.forEach((item, i) => tbody.appendChild(buatBarisStok(item, i + 1)));
  perbaruiTotal();

  // Tambah baris stok baru
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    bersihkanError(form);

    const inputLokasi = $("stokLokasi");
    const inputKode = $("stokKode");
    const inputNama = $("stokNama");
    const inputJenis = $("stokJenis");
    const inputEdisi = $("stokEdisi");
    const inputJumlah = $("stokJumlah");

    const kodeLokasi = inputLokasi.value.trim().toUpperCase();
    const kodeBarang = inputKode.value.trim().toUpperCase();
    const namaBarang = inputNama.value.trim();
    const edisi = inputEdisi.value.trim();
    const stok = Number(inputJumlah.value);
    let valid = true;

    if (!kodeLokasi) {
      setError(inputLokasi, "Kode lokasi wajib diisi.");
      valid = false;
    }
    if (!kodeBarang) {
      setError(inputKode, "Kode barang wajib diisi.");
      valid = false;
    } else if (dataBahanAjar.some((b) => b.kodeBarang === kodeBarang)) {
      setError(inputKode, "Kode barang sudah ada.");
      valid = false;
    }
    if (!namaBarang) {
      setError(inputNama, "Nama barang wajib diisi.");
      valid = false;
    }
    if (!inputJenis.value) {
      setError(inputJenis, "Pilih jenis barang.");
      valid = false;
    }
    if (!/^[1-9]\d*$/.test(edisi)) {
      setError(inputEdisi, "Edisi harus berupa angka (1, 2, 3, ...).");
      valid = false;
    }
    if (inputJumlah.value === "" || !Number.isInteger(stok) || stok < 0) {
      setError(inputJumlah, "Stok harus bilangan bulat 0 atau lebih.");
      valid = false;
    }
    if (!valid) return;

    const itemBaru = {
      kodeLokasi,
      kodeBarang,
      namaBarang,
      jenisBarang: inputJenis.value,
      edisi,
      stok,
      cover: "",
    };
    dataBahanAjar.push(itemBaru);
    tbody.appendChild(buatBarisStok(itemBaru, tbody.rows.length + 1));
    perbaruiTotal();

    form.reset();
    tutupModal("modalStok");
    tampilkanNotif(notif, "success", `Stok "${namaBarang}" berhasil ditambahkan.`);
  });
}

/* =====================================================
   7. TITIK MASUK: pilih fungsi sesuai halaman
   ===================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const halaman = document.body.dataset.page;

  if (halaman === "login") {
    initLogin();
    return;
  }

  const user = wajibLogin();
  if (!user) return;
  initNavbar(user);

  if (halaman === "dashboard") initDashboard(user);
  if (halaman === "tracking") initTracking();
  if (halaman === "stok") initStok();
});
