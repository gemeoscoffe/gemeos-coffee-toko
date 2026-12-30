/**
 * Tabel ongkir di /admin.
 *
 * Di HP tabelnya digambar sebagai kartu, dan nama kolomnya ikut lewat
 * `data-label` -- tanpa itu kotak tarif dan kotak urutan tampil sebagai dua
 * angka tanpa nama, dan yang satu mudah diketik ke yang lain.
 */

const test = require('node:test');
const assert = require('node:assert');
const { buatContext, ambil, pasang } = require('./harness');

const ctx = buatContext(['admin-ongkir.js']);

test('tiap sel tabel ongkir membawa nama kolomnya', function () {
  pasang(ctx, 'ONGKIR_ZONA', [
    { id: 1, nama: 'Jawa', tarif_per_kg: 15000, urutan: 1, provinsi: ['DKI Jakarta', 'Jawa Barat'], aktif: true },
    { id: 2, nama: 'Papua', tarif_per_kg: 0, urutan: 2, provinsi: ['Papua'], aktif: false }
  ]);
  ambil(ctx, 'renderOngkir')();

  const html = ctx.document.getElementById('ongkir-table').innerHTML;
  const sel = html.match(/<td\b[^>]*>/g) || [];
  assert.strictEqual(sel.length, 10);
  assert.deepStrictEqual(sel.filter(function (td) { return !/data-label="/.test(td); }), []);
  assert.match(html, /data-label="Tarif per kg"/);
});

// -- Ongkir otomatis (Biteship) ------------------------------------------------

const BITESHIP = { id: 1, aktif: true, kode_pos_asal: '40123', kurir: ['jne', 'sicepat'], batas_harian: 1000, masalah: null };

function kartu(ubah) {
  pasang(ctx, 'BITESHIP', ubah === null ? null : Object.assign({}, BITESHIP, ubah));
  ambil(ctx, 'renderBiteship')();
  return ctx.document.getElementById('biteship-isi').innerHTML;
}

test('kartu ongkir otomatis menampilkan kode pos dan kurir yang dipakai', function () {
  const html = kartu({});
  assert.match(html, /id="biteship-pos"[^>]*value="40123"/);
  assert.match(html, /value="jne" checked/);
  assert.match(html, /value="sicepat" checked/);
  assert.doesNotMatch(html, /value="jnt" checked/);
  assert.match(html, /id="biteship-aktif" checked/);
});

// Tanpa kode pos asal fungsinya menjawab belum siap dan checkout memakai tarif
// zona. Sakelar yang hijau tanpa keterangan membuat pemilik mengira sudah jalan.
test('kartu mengatakan apa yang sedang dipakai checkout', function () {
  assert.match(kartu({}), /Checkout memakai tarif asli kurir/);
  assert.match(kartu({ kode_pos_asal: null }), /Kode pos asal belum diisi[^<]*tarif per zona/);
  assert.match(kartu({ aktif: false }), /dimatikan[^<]*tarif per zona/);
  assert.match(kartu({ masalah: 'Saldo Biteship habis.' }), /Saldo Biteship habis\.[^<]*tarif per zona/);
});

test('isian yang keliru ditolak sebelum disimpan', function () {
  const periksa = ambil(ctx, 'periksaBiteship');
  assert.match(periksa('4012', ['jne'], true).galat, /5 angka/);
  assert.match(periksa('', ['jne'], true).galat, /5 angka/);
  assert.match(periksa('40123', [], true).galat, /satu kurir/);
  const baik = periksa(' 40123 ', ['jne', 'jnt'], true);
  assert.strictEqual(baik.galat, undefined);
  assert.strictEqual(JSON.stringify(baik.isi), JSON.stringify(
    { aktif: true, kode_pos_asal: '40123', kurir: ['jne', 'jnt'], masalah: null, masalah_sampai: null }));
  assert.strictEqual(periksa('', ['jne'], false).isi.kode_pos_asal, null, 'mematikannya tidak menuntut kode pos');
});
