/**
 * Peta di checkout.
 *
 * Yang diuji di sini terjemahannya: jawaban OpenStreetMap jadi alamat, dan
 * alamat itu jadi kecamatan di daftar kurir. Salah memilih kecamatan tidak
 * berbunyi -- ongkirnya tetap keluar, hanya untuk tempat yang lain.
 */

const test = require('node:test');
const assert = require('node:assert');
const RENDER = require('../public/render.js');
const PETA = require('../public/peta.js');

// Jawaban asli Nominatim, 31 Desember 2026.
const DAGO = { address: { amenity: 'Parc C Coffe & Eatery', road: 'Jalan Kidang Pananjung', suburb: 'Dago', district: 'Coblong',
  city: 'Kota Bandung', state: 'Jawa Barat', postcode: '40135', country_code: 'id' } };
const SLEMAN = { address: { road: 'Jalan Affandi', hamlet: 'Soropadan', village: 'Condongcatur', county: 'Sleman',
  state: 'Daerah Istimewa Yogyakarta', postcode: '55283', country_code: 'id' } };
const KAMPUNG = { address: { village: 'Bencoy', county: 'Sukabumi', state: 'Jawa Barat', country_code: 'id' } };

const area = function (kecamatan, kota, kode_pos) {
  return { id: 'ID' + kecamatan + kode_pos, nama: kecamatan + ', ' + kota + '. ' + kode_pos, kecamatan, kota, provinsi: 'Jawa Barat', kode_pos };
};

test('titik hanya diterima kalau berupa koordinat di Indonesia', function () {
  assert.strictEqual(RENDER.titikSah('-6.8826001,107.6137'), '-6.882600,107.613700');
  assert.strictEqual(RENDER.titikSah(' -6.9 , 107.6 '), '-6.900000,107.600000');
  ['', null, undefined, 'abc', '-6.9', '1.35,103.8,5', '51.5,-0.12', '-33.8,151.2', '<b>,1'].forEach(function (x) {
    assert.strictEqual(RENDER.titikSah(x), '', String(x));
  });
});

test('jawaban peta jadi alamat, kode pos, dan nama-nama daerahnya', function () {
  const p = PETA.bacaAlamatPeta(DAGO);
  assert.strictEqual(p.alamat, 'Jalan Kidang Pananjung, Dago');
  assert.strictEqual(p.cari, '40135');
  assert.strictEqual(p.kota, 'Kota Bandung');
  assert.strictEqual(PETA.bacaAlamatPeta(SLEMAN).alamat, 'Jalan Affandi, Soropadan, Condongcatur');
});

test('tempat tanpa nama jalan tidak mengisi alamat, dan dicari lewat nama desanya', function () {
  const p = PETA.bacaAlamatPeta(KAMPUNG);
  assert.strictEqual(p.alamat, '');
  assert.strictEqual(p.cari, 'Bencoy');
});

test('jawaban peta yang kosong atau di luar negeri tidak menghasilkan apa pun', function () {
  [null, {}, { error: 'Unable to geocode' }, { address: { road: 'Orchard Road', postcode: '23880', country_code: 'sg' } }].forEach(function (j) {
    assert.deepStrictEqual(PETA.bacaAlamatPeta(j), { alamat: '', cari: '', kota: '', nama: [] });
  });
});

test('kecamatan dipilih dari kode posnya kalau hanya ada satu', function () {
  const coblong = area('Coblong', 'Bandung', '40135');
  assert.strictEqual(PETA.pilihArea([coblong], PETA.bacaAlamatPeta(DAGO)), coblong);
  // Peta tidak menyebut "Depok" sama sekali; kode posnya yang menentukan.
  const depok = area('Depok', 'Sleman', '55283');
  assert.strictEqual(PETA.pilihArea([depok], PETA.bacaAlamatPeta(SLEMAN)), depok);
});

test('beberapa kecamatan satu kode pos: dipilih yang namanya disebut peta, kalau tidak ada diserahkan ke pembeli', function () {
  const p = PETA.bacaAlamatPeta(DAGO);
  const coblong = area('Coblong', 'Bandung', '40135');
  assert.strictEqual(PETA.pilihArea([area('Sukajadi', 'Bandung', '40135'), coblong], p), coblong);
  assert.strictEqual(PETA.pilihArea([area('Sukajadi', 'Bandung', '40135'), area('Cicendo', 'Bandung', '40135')], p), null);
});

test('kota yang tidak cocok dengan peta tidak pernah dipilih', function () {
  assert.strictEqual(PETA.pilihArea([area('Coblong', 'Surabaya', '40135')], PETA.bacaAlamatPeta(DAGO)), null);
});

// "Bencoy" itu desa, bukan kecamatan: satu hasil dari nama desa bisa saja
// tempat lain yang kebetulan mirip.
test('pencarian lewat nama butuh nama kecamatan yang sama, bukan sekadar satu hasil', function () {
  const p = PETA.bacaAlamatPeta(KAMPUNG);
  assert.strictEqual(PETA.pilihArea([area('Cireunghas', 'Sukabumi', '43193')], p), null);
  const b = area('Bencoy', 'Sukabumi', '43193');
  assert.strictEqual(PETA.pilihArea([b], p), b);
  assert.strictEqual(PETA.pilihArea([], p), null);
  assert.strictEqual(PETA.pilihArea(null, p), null);
});

test('hasil pencarian yang namanya sama persis hanya tampil sekali', function () {
  const x = [{ display_name: 'Jalan A', lat: 1 }, { display_name: 'Jalan B', lat: 2 }, { display_name: 'Jalan A', lat: 3 }];
  assert.deepStrictEqual(PETA.tanpaKembar(x).map(function (y) { return y.lat; }), [1, 2]);
});

test('titiknya ikut di pesan WhatsApp sebagai tautan peta, dan hilang kalau tidak ditandai', function () {
  const isian = { nama: 'Rina', telepon: '081234567890', email: '', alamat: 'Jalan Kidang Pananjung 12', area_id: 'IDX',
    kecamatan: 'Coblong', kota: 'Bandung', provinsi: 'Jawa Barat', kode_pos: '40135', catatan: '' };
  const r = { baris: [], subtotal: 0, total: null, ongkir: null };
  const dengan = RENDER.pesanCheckout(r, RENDER.periksaTujuan(Object.assign({ titik: '-6.8826,107.6137' }, isian)).bersih);
  assert.match(dengan, /40135\nTitik lokasi: https:\/\/www\.google\.com\/maps\?q=-6\.882600,107\.613700/);
  assert.doesNotMatch(RENDER.pesanCheckout(r, RENDER.periksaTujuan(isian).bersih), /Titik lokasi/);
});
