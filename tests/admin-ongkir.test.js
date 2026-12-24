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
  pasang(ctx, 'ONGKIR_SETELAN', { gratis_ongkir_dari: null });
  ambil(ctx, 'renderOngkir')();

  const html = ctx.document.getElementById('ongkir-table').innerHTML;
  const sel = html.match(/<td\b[^>]*>/g) || [];
  assert.strictEqual(sel.length, 10);
  assert.deepStrictEqual(sel.filter(function (td) { return !/data-label="/.test(td); }), []);
  assert.match(html, /data-label="Tarif per kg"/);
});
