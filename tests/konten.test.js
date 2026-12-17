/**
 * Halaman kebijakan.
 *
 * Yang diuji di sini bukan kalimatnya -- itu urusan pemilik -- melainkan hal
 * yang diam-diam bisa salah: satu janji yang ditulis di dua halaman lalu diubah
 * di salah satunya saja. Tenggat klaim, lama proses, alamat email, dan nomor
 * WhatsApp semuanya muncul lebih dari sekali. Pembeli yang menemukan dua angka
 * berbeda akan memilih yang menguntungkannya, dan dia benar.
 */

const test = require('node:test');
const assert = require('node:assert');
const KONTEN = require('../konten.js');

function halamanDengan(slug) {
  const h = KONTEN.halaman.find(function (x) { return x.slug === slug; });
  assert.ok(h, 'halaman /' + slug + '/ tidak ada');
  return h;
}

// Seluruh teks satu halaman, digabung, supaya bisa dicari apa adanya.
function teks(slug) {
  return halamanDengan(slug).blok.map(function (b) {
    if (b.h) return b.h;
    if (b.p) return b.p;
    if (b.ul) return b.ul.join(' ');
    if (b.tombol) return b.tombol.teks + ' ' + b.tombol.ke;
    if (b.tanya) return b.tanya.q + ' ' + b.tanya.a;
    return '';
  }).join('\n');
}

test('tiap halaman punya slug, judul, ringkasan, dan isi', function () {
  for (const h of KONTEN.halaman) {
    assert.match(h.slug, /^[a-z-]+$/, 'slug tidak aman dipakai di alamat: ' + h.slug);
    assert.ok(h.judul && h.judul.length > 0, h.slug + ' tanpa judul');
    assert.ok(h.ringkas && h.ringkas.length > 0, h.slug + ' tanpa ringkasan');
    assert.ok(Array.isArray(h.blok) && h.blok.length > 0, h.slug + ' tanpa isi');
  }
});

test('slug tidak ada yang kembar', function () {
  const s = KONTEN.halaman.map(function (h) { return h.slug; });
  assert.strictEqual(new Set(s).size, s.length);
});

test('tiap blok berupa bentuk yang bisa dirakit build.js', function () {
  const dikenal = ['h', 'p', 'ul', 'tombol', 'tanya'];
  for (const h of KONTEN.halaman) {
    for (const b of h.blok) {
      const kunci = Object.keys(b);
      assert.strictEqual(kunci.length, 1, h.slug + ': satu blok memuat lebih dari satu bentuk');
      assert.ok(dikenal.indexOf(kunci[0]) !== -1,
        h.slug + ': bentuk blok "' + kunci[0] + '" tidak dikenal build.js dan akan hilang diam-diam');
    }
  }
});

// -- Janji yang ditulis di lebih dari satu tempat ----------------------------

test('lama proses sama di halaman Pengiriman dan Syarat', function () {
  assert.match(teks('pengiriman'), /1 sampai 3 hari kerja/);
  assert.match(teks('syarat'), /1 sampai 3 hari kerja/);
});

test('tenggat klaim sama di halaman Retur dan Syarat', function () {
  assert.match(teks('retur'), /2 x 24 jam/);
  assert.match(teks('syarat'), /2 x 24 jam/);
});

test('paket hilang ditanggung toko, bukan dilempar ke pembeli', function () {
  assert.match(teks('pengiriman'), /kami ganti lebih dulu/);
  assert.match(teks('syarat'), /kami ganti lebih dulu/);
  assert.match(teks('retur'), /hilang di tangan kurir/);
});

test('video buka paket disebut sebagai syarat klaim', function () {
  assert.match(teks('retur'), /video/i);
  assert.match(teks('syarat'), /video/i);
});

// -- Jalur kontak ------------------------------------------------------------

test('halaman Kontak memakai email dan WhatsApp yang sama dengan yang dipakai build.js', function () {
  const t = teks('kontak');
  assert.ok(t.indexOf(KONTEN.kontak.email) !== -1, 'email di halaman Kontak berbeda dari KONTEN.kontak');
  assert.ok(t.indexOf(KONTEN.kontak.whatsapp) !== -1, 'tautan WhatsApp tidak ada di halaman Kontak');
  assert.ok(t.indexOf(KONTEN.kontak.whatsappTampil) !== -1, 'nomor WhatsApp tidak tertulis di halaman Kontak');
});

test('nomor WhatsApp yang ditampilkan sama dengan yang ada di tautannya', function () {
  const angkaTautan = KONTEN.kontak.whatsapp.replace(/\D/g, '');
  const angkaTampil = KONTEN.kontak.whatsappTampil.replace(/\D/g, '');
  const angkaE164 = KONTEN.kontak.whatsappE164.replace(/\D/g, '');
  assert.strictEqual(angkaTampil, angkaTautan);
  assert.strictEqual(angkaE164, angkaTautan);
});

// Alamat login /admin ada di tabel app_users dan tidak boleh bocor ke halaman
// publik sebagai alamat layanan pelanggan -- keduanya sengaja dipisah.
test('email login pengelola tidak dipakai sebagai alamat layanan pelanggan', function () {
  assert.notStrictEqual(KONTEN.kontak.email, 'gemeoscoffe@gmail.com');
  for (const h of KONTEN.halaman) {
    assert.ok(teks(h.slug).indexOf('gemeoscoffe@gmail.com') === -1,
      h.slug + ' menyebut email login pengelola');
  }
});

// -- FAQ dan halaman reseller (2026-12-17) ----------------------------------
//
// FAQ menjawab yang paling sering ditanyakan di chat: beda Original dan
// Premium, halal, dan umur simpan. Angka di dalamnya datang dari pemilik dan
// dokumennya, jadi yang dijaga di sini adalah angkanya tidak berubah di satu
// tempat saja.

test('FAQ ada dan tiap tanya-jawabnya lengkap', function () {
  const h = halamanDengan('faq');
  const tanya = h.blok.filter(function (b) { return b.tanya; });
  assert.ok(tanya.length >= 6, 'FAQ terlalu sedikit pertanyaan');
  tanya.forEach(function (b) {
    assert.ok(b.tanya.q && /\?$/.test(b.tanya.q.trim()), 'pertanyaan harus diakhiri tanda tanya: ' + b.tanya.q);
    assert.ok(b.tanya.a && b.tanya.a.length > 20, 'jawaban kosong untuk: ' + b.tanya.q);
  });
});

test('FAQ menyebut nomor halal dan umur simpan dari pemilik', function () {
  const t = teks('faq');
  assert.match(t, /ID32110053138700426/);
  assert.match(t, /3 bulan/);
  assert.match(t, /1 bulan/);
});

test('FAQ menjelaskan beda Original dan Premium, termasuk aturan biji utuh', function () {
  const t = teks('faq');
  assert.match(t, /Original/);
  assert.match(t, /Premium/);
  assert.match(t, /biji utuh/i);
  assert.match(t, /pecah/i);
  assert.match(t, /harga Premium/i, 'aturan Original + Biji = harga Premium harus dijelaskan');
});

test('janji pengiriman dan klaim di FAQ sama dengan halaman kebijakan', function () {
  const t = teks('faq');
  assert.match(t, /1 sampai 3 hari kerja/);
  assert.match(t, /2 x 24 jam/);
});

test('halaman reseller mengajak lewat WhatsApp yang sama, dengan pesan terisi', function () {
  const h = halamanDengan('reseller');
  const tombol = h.blok.filter(function (b) { return b.tombol; });
  assert.ok(tombol.length >= 1, 'halaman reseller tanpa tombol');
  assert.ok(tombol.some(function (b) {
    return b.tombol.ke.indexOf(KONTEN.kontak.whatsapp + '?text=') === 0;
  }), 'tombolnya harus ke WhatsApp toko dengan pesan terisi');
});

// Pesanan sekarang ditutup di WhatsApp; halaman Pengiriman tidak boleh lagi
// menjanjikan tarif kurir yang muncul "saat checkout".
test('halaman Pengiriman tidak lagi menjanjikan ongkir muncul saat checkout', function () {
  assert.doesNotMatch(teks('pengiriman'), /muncul saat checkout/);
});

test('halaman Kontak mencantumkan semua marketplace dengan tautan yang sama', function () {
  const RENDER = require('../public/render.js');
  const t = teks('kontak');
  RENDER.MARKETPLACES.forEach(function (m) {
    assert.ok(t.indexOf(m.url) !== -1, 'Kontak tidak menautkan ' + m.nama);
  });
});
