/**
 * Kerangka /admin: catatan bantuan yang dilipat.
 *
 * Tiap kartu di /admin dibuka dengan penjelasan, dan sebagian sudah sepanjang
 * satu paragraf -- yang membuat formulirnya sendiri tenggelam. Yang panjang
 * dilipat jadi dua baris dengan tombol Selengkapnya; yang pendek dibiarkan,
 * karena tombol untuk membuka satu baris yang sudah terbaca utuh hanya
 * menambah satu hal untuk ditekan.
 */

const test = require('node:test');
const assert = require('node:assert');
const { buatContext, ambil } = require('./harness');

const ctx = buatContext(['admin-nav.js']);
const catatanPerluDilipat = ambil(ctx, 'catatanPerluDilipat');

test('catatan pendek dibiarkan utuh', function () {
  assert.strictEqual(catatanPerluDilipat('Boleh lebih dari satu. Tersimpan begitu dicentang.'), false);
  assert.strictEqual(catatanPerluDilipat(''), false);
  assert.strictEqual(catatanPerluDilipat(null), false);
});

test('catatan sepanjang paragraf dilipat', function () {
  assert.strictEqual(catatanPerluDilipat('Kolom Stok Terendah adalah varian paling tipis di produk itu. ' +
    'Stok toko diisi tangan dan berdiri sendiri, tidak diambil dari catatan bahan baku di dashboard. ' +
    'Tidak dibatasi berarti varian itu selalu bisa dipesan.'), true);
});

// Catatan di admin.html ditulis berbaris-baris dengan indentasi; spasi itu
// bukan isi dan tidak boleh membuat catatan pendek terhitung panjang.
test('spasi dan baris baru tidak ikut dihitung', function () {
  assert.strictEqual(catatanPerluDilipat('Produk baru\n          masuk dalam keadaan\n          disembunyikan.' +
    ' '.repeat(300)), false);
});

// ---------------------------------------------------------------------------
// Tampilan /admin mengikuti tokonya
// ---------------------------------------------------------------------------

const fs = require('node:fs');
const path = require('node:path');
const baca = function (nama) { return fs.readFileSync(path.join(__dirname, '..', 'public', nama), 'utf8'); };

test('admin memakai cokelat logo, tidak ada lagi biru dan emas lama', function () {
  const css = baca('styles.css');
  assert.match(css, /--aksen: #694013;/);
  assert.doesNotMatch(css, /--blue|--brand-gold|2563eb|1d4ed8|eff4ff|9db8f5|37, 99, 235|e8a33d|d98a1f|b8791d/i);
});

test('halaman masuk dan sidebar memakai logo asli, bukan huruf G', function () {
  const html = baca('admin.html');
  assert.strictEqual((html.match(/src="\/logo\.webp"/g) || []).length, 2);
  assert.strictEqual((html.match(/class="merek-tulis"/g) || []).length, 2);
  assert.doesNotMatch(html, /brand-mark/);
});

// Kartu katalog hanya memuat foto, nama, dan harga. Catatan yang menjanjikan
// Ringkas tampil di sana membuat pemiliknya mencari tulisan yang tidak ada.
test('catatan Ringkas dan Kategori menyebut tempat tampilnya yang sebenarnya', function () {
  const html = baca('admin.html');
  const js = baca('admin-katalog.js');
  assert.doesNotMatch(html + js, /tampil di kartu katalog/);
  assert.match(js, /'toko-e-ringkas'[\s\S]{0,200}Google[\s\S]{0,80}WhatsApp/);
  assert.doesNotMatch(html, /satu tombol filter|paling kiri/);
});

// Satu </div> berlebih di satu layar mengeluarkan semua layar sesudahnya dari
// bingkainya: isinya tetap tampil dan tetap bisa dipakai, hanya terdorong ke
// kolom sebelah. Pernah tayang pada 31 Desember 2026.
test('semua layar admin berada di dalam bingkai yang sama', function () {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public', 'admin.html'), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '');
  let dalam = 0;
  const layar = [];
  for (const m of html.matchAll(/<(\/?)div\b[^>]*>/g)) {
    dalam += m[1] ? -1 : 1;
    if (/class="content/.test(m[0])) layar.push(dalam);
  }
  assert.strictEqual(dalam, 0, 'jumlah <div> dan </div> tidak sama');
  assert.ok(layar.length >= 6);
  assert.strictEqual(new Set(layar).size, 1, 'kedalaman layar: ' + layar.join(', '));
});
