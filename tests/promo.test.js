/**
 * Promo: diskon harga dan gratis ongkir dari menu Diskon & Promo di /admin.
 *
 * Harga di web_varian selalu harga normal. Potongannya dihitung di sini, sekali,
 * waktu toko dibangun -- jadi kartu, halaman produk, keranjang, dan pesan
 * WhatsApp tidak mungkin menyebut angka yang berbeda.
 */

const test = require('node:test');
const assert = require('node:assert');
const RENDER = require('../public/render.js');

const HARI = '2026-12-30';

function data(diskon) {
  return {
    basisFoto: 'https://contoh/produk', seksi: [], foto: [],
    produk: [
      { id: 1, slug: 'arabika', nama: 'Kopi Arabika', opsi_giling: ['Biji'] },
      { id: 2, slug: 'robusta', nama: 'Kopi Robusta', opsi_giling: ['Biji'] }
    ],
    varian: [
      { id: 10, produk_id: 1, label_ukuran: '200 g', harga: 58000, harga_coret: null, stok: null },
      { id: 11, produk_id: 1, label_ukuran: '1 kg', harga: 180000, harga_coret: null, stok: null },
      { id: 13, produk_id: 2, label_ukuran: '200 g', harga: 47000, harga_coret: null, stok: null }
    ],
    kategori: [{ id: 5, nama: 'Specialty', slug: 'specialty', urutan: 1, aktif: true }],
    produkKategori: [{ produk_id: 1, kategori_id: 5 }],
    diskon: diskon || []
  };
}

function potongan(isi) {
  return Object.assign({ id: 1, jenis: 'potongan', persen: 5, minimal: null, kategori_id: null, produk_id: null,
    tulisan: null, mulai: null, selesai: null, aktif: true }, isi || {});
}
function ongkir(isi) {
  return Object.assign({ id: 2, jenis: 'gratis_ongkir', persen: null, minimal: 150000, kategori_id: null, produk_id: null,
    tulisan: null, mulai: null, selesai: null, aktif: true }, isi || {});
}
const harga = function (d, id) { const v = d.varian.find(function (x) { return x.id === id; }); return [v.harga, v.harga_coret]; };

test('tanpa promo harganya apa adanya, dan harga coret lama tidak lagi dianggap diskon', function () {
  const asal = data();
  asal.varian[0].harga_coret = 70000;
  const d = RENDER.terapkanPromo(asal, HARI);
  assert.deepStrictEqual(harga(d, 10), [58000, null]);
  assert.strictEqual(d.gratisOngkirDari, null);
  assert.deepStrictEqual(d.promo, []);
  assert.strictEqual(RENDER.promoBeranda(d), '');
});

test('diskon semua kopi memotong tiap ukuran dan menyimpan harga normalnya untuk dicoret', function () {
  const asal = data([potongan()]);
  const d = RENDER.terapkanPromo(asal, HARI);
  assert.deepStrictEqual(harga(d, 10), [55100, 58000]);
  assert.deepStrictEqual(harga(d, 13), [44650, 47000]);
  assert.strictEqual(asal.varian[0].harga, 58000, 'data asalnya tidak ikut berubah');
});

test('diskon kategori atau produk hanya mengenai isinya', function () {
  let d = RENDER.terapkanPromo(data([potongan({ kategori_id: 5, persen: 10 })]), HARI);
  assert.deepStrictEqual(harga(d, 10), [52200, 58000]);
  assert.deepStrictEqual(harga(d, 13), [47000, null]);
  d = RENDER.terapkanPromo(data([potongan({ produk_id: 2, persen: 10 })]), HARI);
  assert.deepStrictEqual(harga(d, 10), [58000, null]);
  assert.deepStrictEqual(harga(d, 13), [42300, 47000]);
});

test('dua diskon yang bertumpuk tidak dijumlahkan: yang terbesar yang dipakai', function () {
  const d = RENDER.terapkanPromo(data([potongan(), potongan({ id: 3, kategori_id: 5, persen: 20 })]), HARI);
  assert.deepStrictEqual(harga(d, 10), [46400, 58000]);
  assert.deepStrictEqual(harga(d, 13), [44650, 47000]);
});

test('promo hanya berlaku di antara tanggalnya, hari pertama dan terakhir ikut', function () {
  const status = function (isi) { return RENDER.statusPromo(potongan(isi), HARI); };
  assert.strictEqual(status({ mulai: HARI, selesai: HARI }), 'berjalan');
  assert.strictEqual(status({ mulai: '2026-12-31' }), 'terjadwal');
  assert.strictEqual(status({ selesai: '2026-12-29' }), 'berakhir');
  assert.strictEqual(status({ aktif: false }), 'mati');
  const d = RENDER.terapkanPromo(data([potongan({ mulai: '2026-12-31' }), ongkir({ selesai: '2026-12-29' })]), HARI);
  assert.deepStrictEqual(harga(d, 10), [58000, null]);
  assert.strictEqual(d.gratisOngkirDari, null);
});

// Toko dibangun di server yang jamnya UTC. Pukul 00.05 di Bandung masih
// kemarin di sana, dan promo yang mulai hari ini akan terlambat tujuh jam.
test('harinya dihitung menurut WIB', function () {
  assert.strictEqual(RENDER.hariWib(Date.UTC(2026, 11, 30, 17, 5)), '2026-12-31');
  assert.strictEqual(RENDER.hariWib(Date.UTC(2026, 11, 30, 16, 55)), '2026-12-30');
});

test('gratis ongkir memakai belanja minimal yang paling rendah', function () {
  const d = RENDER.terapkanPromo(data([ongkir(), ongkir({ id: 4, minimal: 100000 })]), HARI);
  assert.strictEqual(d.gratisOngkirDari, 100000);
  assert.deepStrictEqual(harga(d, 10), [58000, null], 'harga kopinya tidak ikut terpotong');
});

test('tulisan di bawah spanduk dibuat dari promonya, dan bisa diganti pemilik', function () {
  const d = data();
  const judul = function (p) { return RENDER.tulisanPromo(d, p).judul; };
  assert.strictEqual(judul(potongan()), 'Diskon 5% semua kopi');
  assert.strictEqual(judul(potongan({ persen: '12.50', kategori_id: 5 })), 'Diskon 12,5% Specialty');
  assert.strictEqual(judul(potongan({ produk_id: 2 })), 'Diskon 5% Kopi Robusta');
  assert.strictEqual(judul(ongkir()), 'Gratis ongkir belanja minimal Rp150.000');
  assert.strictEqual(judul(potongan({ tulisan: 'Promo Tahun Baru' })), 'Promo Tahun Baru');
  assert.strictEqual(judul(potongan({ tulisan: '   ' })), 'Diskon 5% semua kopi');
  assert.match(RENDER.tulisanPromo(d, potongan({ selesai: '2027-01-10' })).ket, /sampai 10 Januari 2027/);
  assert.strictEqual(RENDER.tulisanPromo(d, potongan({ kategori_id: 5 })).url, '/kategori/specialty/');
  assert.strictEqual(RENDER.tulisanPromo(d, potongan({ produk_id: 2 })).url, '/produk/robusta/');
  assert.strictEqual(RENDER.tulisanPromo(d, ongkir()).url, '/shop/');
});

test('halaman depan menaruh promo tepat di bawah spanduk, tanpa menjalankan HTML dari tulisannya', function () {
  const d = RENDER.terapkanPromo(data([potongan({ tulisan: '<b>Obral</b>' }), ongkir()]), HARI);
  const html = RENDER.beranda(d);
  assert.ok(html.indexOf('spanduk-utama') < html.indexOf('class="promo"'));
  assert.ok(html.indexOf('class="promo"') < html.indexOf('class="ktg"'));
  assert.match(html, /&lt;b&gt;Obral&lt;\/b&gt;/);
  assert.strictEqual((html.match(/class="promo-kartu"/g) || []).length, 2);
});

test('diskon yang tidak mengenai satu produk pun tidak diumumkan', function () {
  const d = data([potongan({ kategori_id: 5 })]);
  d.produkKategori = [];
  assert.deepStrictEqual(RENDER.terapkanPromo(d, HARI).promo, []);
});

test('keranjang menyebut kurang berapa lagi, lalu gratis ongkir, sampai ke pesan WhatsApp', function () {
  const katalog = { produk: [{ id: 1, nama: 'Kopi Arabika', slug: 'arabika' }],
    varian: [{ id: 10, produk_id: 1, label_ukuran: '200 g', harga: 55100, stok: null }] };
  const kaki = function (q, dari) { return RENDER.kakiKeranjang(RENDER.ringkasKeranjang(katalog, [{ v: 10, q: q, g: null }]), 'https://wa.me/62', dari); };
  assert.match(kaki(2, 150000), /Tambah <b>Rp39\.800<\/b> lagi untuk gratis ongkir/);
  assert.match(decodeURIComponent(kaki(2, 150000)), /belum termasuk ongkir/);
  assert.match(kaki(3, 150000), /kamu dapat gratis ongkir/i);
  assert.match(decodeURIComponent(kaki(3, 150000)), /Total: Rp165\.300 \(gratis ongkir, belanja minimal Rp150\.000\)/);
  assert.doesNotMatch(kaki(3, 150000), /Belum termasuk ongkos kirim/);
  assert.doesNotMatch(kaki(3, null), /gratis ongkir/i);
});

// Dua diskon yang bertumpuk tidak dijumlahkan, jadi yang kalah tidak boleh ikut
// diumumkan: "Diskon 5% semua kopi" di sebelah "Diskon 10% semua kopi" membuat
// pembeli menebak harga mana yang benar.
test('promo yang kalah oleh promo lain tidak diumumkan', function () {
  const id = function (diskon) { return RENDER.terapkanPromo(data(diskon), HARI).promo.map(function (p) { return p.id; }); };
  assert.deepStrictEqual(id([potongan({ id: 1, persen: 5 }), potongan({ id: 3, persen: 10 })]), [3]);
  assert.deepStrictEqual(id([potongan({ id: 1, persen: 5 }), potongan({ id: 3, persen: 10, produk_id: 1 })]), [3, 1], 'yang 5% masih berlaku di Robusta');
  assert.deepStrictEqual(id([potongan({ id: 1, persen: 5 }), potongan({ id: 3, persen: 5 })]), [1], 'yang kembar cukup sekali');
  assert.deepStrictEqual(id([ongkir({ id: 2, minimal: 300000 }), ongkir({ id: 4, minimal: 200000 })]), [4]);
});

test('keterangan ongkir di produk dan FAQ ikut menyebut gratis ongkir selama promonya berjalan', function () {
  const isi = data([ongkir({ minimal: 200000 })]);
  isi.seksi = [
    { id: 1, halaman: 'faq', blok: 'tanya', judul: 'Berapa ongkirnya?', teks: 'Ongkir dihitung dari kota tujuan.', urutan: 1 },
    { id: 2, halaman: 'faq', blok: 'tanya', judul: 'Apakah halal?', teks: 'Ya.', urutan: 2 }
  ];
  const ada = RENDER.terapkanPromo(isi, HARI);
  const kalimat = 'Gratis ongkir untuk belanja minimal Rp200.000, dihitung dari total harga kopi.';
  assert.strictEqual(RENDER.kalimatGratisOngkir(ada), kalimat);
  assert.ok(RENDER.produk(ada, ada.produk[0]).includes(kalimat));
  assert.strictEqual(RENDER.faq(ada).split(kalimat).length - 1, 1, 'hanya di pertanyaan soal ongkir');
  assert.ok(RENDER.faqJsonld(ada).mainEntity[0].acceptedAnswer.text.endsWith(kalimat));

  const tanpa = RENDER.terapkanPromo(Object.assign({}, isi, { diskon: [] }), HARI);
  assert.strictEqual(RENDER.kalimatGratisOngkir(tanpa), '');
  assert.doesNotMatch(RENDER.produk(tanpa, tanpa.produk[0]) + RENDER.faq(tanpa), /gratis ongkir/i);
});
