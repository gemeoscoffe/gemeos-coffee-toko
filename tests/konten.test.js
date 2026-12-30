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
      // gratisOngkir bukan bentuk, melainkan tanda di paragraf yang menerangkan
      // ongkir: build.js menambah kalimat promonya di situ.
      const kunci = Object.keys(b).filter(function (k) { return !(k === 'gratisOngkir' && b.p); });
      assert.strictEqual(kunci.length, 1, h.slug + ': satu blok memuat lebih dari satu bentuk');
      assert.ok(dikenal.indexOf(kunci[0]) !== -1,
        h.slug + ': bentuk blok "' + kunci[0] + '" tidak dikenal build.js dan akan hilang diam-diam');
    }
  }
});

test('tiap paragraf yang bilang ongkir dihitung ditandai, supaya promonya ikut disebut', function () {
  const tanda = KONTEN.halaman.filter(function (h) { return h.blok.some(function (b) { return b.gratisOngkir; }); })
    .map(function (h) { return h.slug; });
  assert.deepStrictEqual(tanda.sort(), ['pengiriman', 'syarat']);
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
  assert.match(teks('pengiriman'), /uangmu kami kembalikan 100%/);
  assert.match(teks('syarat'), /uangmu kami kembalikan 100%/);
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
// Isi FAQ pindah ke database (web_seksi, halaman 'faq') pada 2026-12-21 supaya
// pemilik bisa menyuntingnya sendiri di /admin; bentuknya diuji di
// render.test.js. Yang tersisa di sini halaman reseller.

test('halaman reseller mengajak lewat WhatsApp yang sama, dengan pesan terisi', function () {
  const h = halamanDengan('reseller');
  const tombol = h.blok.filter(function (b) { return b.tombol; });
  assert.ok(tombol.length >= 1, 'halaman reseller tanpa tombol');
  assert.ok(tombol.some(function (b) {
    return b.tombol.ke.indexOf(KONTEN.kontak.whatsapp + '?text=') === 0;
  }), 'tombolnya harus ke WhatsApp toko dengan pesan terisi');
});

// Sejak 31 Desember 2026 ongkirnya dihitung waktu pembeli mengisi alamat. Yang
// memesan lewat chat tetap diberi tahu di WhatsApp.
test('halaman Pengiriman menyebut kedua cara mengetahui ongkir', function () {
  assert.match(teks('pengiriman'), /Ongkir[^.]*berat paket/);
  assert.match(teks('pengiriman'), /mengisi alamat pengiriman/);
  assert.match(teks('pengiriman'), /WhatsApp[^.]*sebelum kamu membayar/);
});

// Isian alamat menetap di peramban pembeli dan kecamatannya dikirim ke penghitung
// ongkir. Dua-duanya data pembeli, jadi halaman Privasi harus menyebutnya.
test('halaman Privasi menyebut isian alamat dan penghitung ongkir', function () {
  assert.match(teks('privasi'), /alamat yang kamu isi[^.]*disimpan di peramban/i);
  assert.match(teks('privasi'), /Biteship[^.]*kecamatan tujuan dan berat paket/);
  assert.match(teks('privasi'), /email[^,]*, kalau kamu mengisinya/i);
});

test('halaman Kontak mencantumkan semua marketplace dengan tautan yang sama', function () {
  const RENDER = require('../public/render.js');
  const t = teks('kontak');
  RENDER.MARKETPLACES.forEach(function (m) {
    assert.ok(t.indexOf(m.url) !== -1, 'Kontak tidak menautkan ' + m.nama);
  });
});

// Formulir alamat ada sejak 31 Desember 2026, tapi pesanannya tetap ditutup di
// WhatsApp: emailnya boleh kosong dan belum ada penyedia pembayaran. Halaman
// kebijakan yang masih menyebut ketiganya menjanjikan hal yang tidak terjadi --
// resi "lewat email" yang tidak akan pernah datang, dan pembayaran "oleh
// penyedia berizin" yang sebenarnya transfer biasa (pemeriksaan 2026-12-25).
test('halaman kebijakan menggambarkan pesanan lewat WhatsApp, bukan checkout dengan email', function () {
  ['pengiriman', 'retur', 'syarat', 'privasi'].forEach(function (slug) {
    assert.doesNotMatch(teks(slug), /checkout/i, '/' + slug + '/ masih menyebut checkout');
  });
  assert.match(teks('pengiriman'), /resi[^.]*WhatsApp/, 'nomor resi dikirim lewat WhatsApp');
  assert.doesNotMatch(teks('pengiriman'), /resi[^.]*email/);
  assert.doesNotMatch(teks('privasi'), /penyedia pembayaran/);
  assert.doesNotMatch(teks('syarat'), /penyedia pembayaran|gugur dengan sendirinya/);
  assert.doesNotMatch(teks('syarat'), /Kami mengirim email yang berkaitan dengan pesananmu/);
});

// Pemilik mengganti "Rusak Kami Ganti" dengan "Jaminan Uang Kembali 100%" pada
// 30 Desember 2026. Label di bilah atas menjanjikan uang, jadi halaman yang
// ditujunya tidak boleh lagi berkata uang hanya kembali kalau stoknya kosong.
test('jaminan uang kembali sama bunyinya di halaman retur dan di halaman depan', function () {
  const semua = JSON.stringify(KONTEN);
  assert.doesNotMatch(semua, /kami ganti lebih dulu|kalau stoknya sedang tidak ada/);
  assert.match(teks('retur'), /uang kembali 100%/i);
  assert.match(teks('retur'), /2 x 24 jam/, 'syaratnya tetap disebut');
  const alasan = KONTEN.kenapa.find(function (k) { return k.ikon === 'perisai'; });
  assert.strictEqual(alasan.judul, 'Jaminan Uang Kembali 100%');
  assert.match(alasan.teks, /bermasalah, hilang di ekspedisi, atau harus diretur/, 'kapan jaminannya berlaku ikut disebut');
  assert.match(teks('retur'), /masalah dengan barangnya/);
});
