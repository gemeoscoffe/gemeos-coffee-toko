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
