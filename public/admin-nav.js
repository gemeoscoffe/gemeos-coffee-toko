/**
 * Perpindahan halaman di /admin.
 *
 * Bentuknya sengaja sama dengan dashboard di gemeos-coffee-v2 -- sidebar
 * berkelompok, satu `div.content` per halaman, judul dan satu kalimat
 * keterangan di topbar. Dua situs ini dikelola orang yang sama dari mesin yang
 * sama; menu yang berbeda cara kerjanya di dua tempat berarti dua hal yang
 * harus diingat, bukan satu.
 *
 * Semua halaman sudah ada di HTML sejak awal dan hanya disembunyikan. Tidak ada
 * yang dimuat ulang saat berpindah: seluruh isi /admin cuma empat tabel kecil
 * yang sudah diambil sekali waktu masuk, dan memuat ulang tiap pindah menu
 * hanya menambah jeda tanpa menambah kebenaran.
 */

const HALAMAN_ADMIN = {
  produk:  { judul: 'Produk & Varian',  sub: 'Yang dijual, ukurannya, harganya, stoknya, fotonya' },
  diskon:  { judul: 'Diskon & Promo',   sub: 'Diskon harga, gratis ongkir, dan tulisannya di toko' },
  ongkir:  { judul: 'Ongkos Kirim',     sub: 'Tarif per zona' },
  depan:   { judul: 'Halaman Depan',    sub: 'Spanduk, alasan, cerita, testimoni dan alamat' },
  tentang: { judul: 'Tentang Kami',     sub: 'Isi halaman /tentang/' },
  faq:     { judul: 'FAQ',              sub: 'Tanya-jawab di halaman /faq/' }
};

function showHalamanAdmin(nama) {
  Object.keys(HALAMAN_ADMIN).forEach(function(p) {
    document.getElementById('page-' + p).classList.toggle('hidden', p !== nama);
    document.getElementById('nav-' + p).classList.toggle('active', p === nama);
  });
  document.getElementById('page-title-text').textContent = HALAMAN_ADMIN[nama].judul;
  document.getElementById('page-subtitle').textContent = HALAMAN_ADMIN[nama].sub;
  if (nama === 'diskon') segarkanDiskon();
}

// Di bawah 900px sidebarnya jadi laci. Harus tertutup tiap kali berpindah;
// kalau tidak, menyentuh menu di HP mengganti halaman di belakang panel yang
// masih menutupinya.
function setSidebarAdmin(buka) {
  document.querySelector('.sidebar').classList.toggle('open', buka);
  document.getElementById('sidebar-overlay').classList.toggle('hidden', !buka);
}

// ---------------------------------------------------------------------------
// Catatan bantuan yang dilipat
//
// Tiap kartu dibuka dengan penjelasan, dan sebagian sudah sepanjang satu
// paragraf: formulirnya sendiri tenggelam di bawah tulisan abu-abu. Yang
// panjang dilipat jadi dua baris dengan tombol Selengkapnya. Isinya tetap utuh
// di HTML -- hanya tidak menghabiskan layar sebelum diminta.
//
// Panjang teks hanya saringan pertama. Yang menentukan adalah apakah teksnya
// benar-benar lebih dari dua baris di lebar kartunya: catatan 200 huruf muat
// dua baris di laptop, dan tombol Selengkapnya untuk teks yang sudah terbaca
// utuh hanya menambah satu hal untuk ditekan. Karena itu catatan di halaman
// yang tersembunyi baru diukur begitu halamannya dibuka.
//
// Kartu-kartunya digambar ulang dengan innerHTML tiap kali datanya berubah,
// jadi catatan yang sudah dibuka diingat menurut awal teksnya. Kalau tidak,
// menyimpan satu kotak isian akan melipat lagi penjelasan yang sedang dibaca.
// ---------------------------------------------------------------------------

const CATATAN_BATAS = 140;
const CATATAN_TERBUKA = new Set();

function catatanPerluDilipat(teks) {
  if (teks === null || teks === undefined) return false;
  return String(teks).replace(/\s+/g, ' ').trim().length > CATATAN_BATAS;
}

function lipatCatatan() {
  document.querySelectorAll('.card-note:not([data-lipat]), .note:not([data-lipat])').forEach(function(p) {
    const teks = p.textContent.replace(/\s+/g, ' ').trim();
    if (!catatanPerluDilipat(teks)) { p.setAttribute('data-lipat', 'pendek'); return; }
    if (!p.offsetParent) return;   // halamannya belum tampil; diukur nanti

    p.classList.add('terlipat');
    if (p.scrollHeight <= p.clientHeight + 1) {
      p.classList.remove('terlipat');
      p.setAttribute('data-lipat', 'muat');
      return;
    }

    p.setAttribute('data-lipat', 'ya');
    p.classList.add('berlipat');

    const kunci = teks.slice(0, 80);
    const tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.className = 'catatan-tombol';

    const atur = function(buka) {
      p.classList.toggle('terlipat', !buka);
      tombol.textContent = buka ? 'Ringkas' : 'Selengkapnya';
      tombol.setAttribute('aria-expanded', buka ? 'true' : 'false');
    };
    tombol.addEventListener('click', function() {
      const buka = p.classList.contains('terlipat');
      if (buka) CATATAN_TERBUKA.add(kunci); else CATATAN_TERBUKA.delete(kunci);
      atur(buka);
    });

    atur(CATATAN_TERBUKA.has(kunci));
    p.insertAdjacentElement('afterend', tombol);
  });
}

document.addEventListener('DOMContentLoaded', function() {
  // Catatan baru muncul dua cara: kartu yang digambar ulang (childList) dan
  // halaman yang ditampilkan dengan mengganti kelasnya (attributes). Dua-duanya
  // terlihat dari sini, jadi tidak ada penggambar yang harus ingat memanggil.
  // Satu kali per bingkai cukup -- penggambaran ulang datang berombongan.
  let tertunda = false;
  new MutationObserver(function() {
    if (tertunda) return;
    tertunda = true;
    requestAnimationFrame(function() { tertunda = false; lipatCatatan(); });
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  lipatCatatan();

  Object.keys(HALAMAN_ADMIN).forEach(function(p) {
    document.getElementById('nav-' + p).addEventListener('click', function(e) {
      e.preventDefault();
      showHalamanAdmin(p);
      setSidebarAdmin(false);
    });
  });

  document.getElementById('nav-toggle').addEventListener('click', function() {
    setSidebarAdmin(!document.querySelector('.sidebar').classList.contains('open'));
  });
  document.getElementById('sidebar-overlay').addEventListener('click', function() { setSidebarAdmin(false); });
});
