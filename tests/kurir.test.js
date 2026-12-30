/**
 * Ongkir asli kurir di checkout.
 *
 * Tarifnya datang dari fungsi `ongkir` di Supabase, yang bertanya ke Biteship.
 * Yang diuji di sini bagian yang memutuskan berapa yang dibayar pembeli: kurir
 * mana yang terpilih, apa arti gratis ongkir kalau kurirnya lebih dari satu,
 * dan bahwa total tidak pernah disebut sebelum ongkirnya diketahui.
 */

const test = require('node:test');
const assert = require('node:assert');
const RENDER = require('../public/render.js');

const PILIHAN = [
  { kode: 'jne:reg', kurir: 'JNE', layanan: 'Reguler', lama: '1-2 hari', harga: 12000 },
  { kode: 'sicepat:best', kurir: 'SiCepat', layanan: 'Besok Sampai Tujuan', lama: '1 hari', harga: 20000 }
];

const KATALOG = {
  produk: [{ id: 1, nama: 'Kopi Satu', slug: 'satu', foto: null }],
  varian: [
    { id: 10, produk_id: 1, label_ukuran: '200 g', harga: 60000, stok: null, berat_kirim_g: 240 },
    { id: 11, produk_id: 1, label_ukuran: '1 kg', harga: 250000, stok: 1, berat_kirim_g: 1100 }
  ]
};
const ZONA = [{ id: 1, nama: 'Jawa', tarif_per_kg: 20000, urutan: 1, aktif: true, provinsi: ['Jawa Barat'] }];

const dasar = function (isi) { return RENDER.ringkasPesanan(KATALOG, isi, { provinsi: 'Jawa Barat' }, ZONA, null); };
const TARIF = { berat: 480, pilihan: PILIHAN };

function alamat(ubah) {
  return Object.assign({
    nama: 'Rina Wijaya', email: 'rina@contoh.com', telepon: '081234567890',
    alamat: 'Jalan Merdeka nomor 12, RT 03 RW 05',
    area_id: 'IDNP9IDNC22IDND270IDZ40132', area_nama: 'Coblong, Bandung, Jawa Barat. 40132',
    kecamatan: 'Coblong', kota: 'Bandung', provinsi: 'Jawa Barat', kode_pos: '40132'
  }, ubah || {});
}

// -- Memilih kurir ------------------------------------------------------------

test('tanpa pilihan pembeli, yang termurah yang dipakai', function () {
  const r = RENDER.pakaiKurir(dasar([{ v: 10, q: 2 }]), TARIF, null, null);
  assert.strictEqual(r.ongkir.kode, 'jne:reg');
  assert.strictEqual(r.ongkir.ongkir, 12000);
  assert.strictEqual(r.subtotal, 120000);
  assert.strictEqual(r.total, 132000);
  assert.strictEqual(r.bolehLanjut, true);
});

test('kurir yang dipilih pembeli dipakai, kode yang tidak ada kembali ke termurah', function () {
  const r = dasar([{ v: 10, q: 2 }]);
  assert.strictEqual(RENDER.pakaiKurir(r, TARIF, 'sicepat:best', null).total, 140000);
  assert.strictEqual(RENDER.pakaiKurir(r, TARIF, 'pos:x', null).ongkir.kode, 'jne:reg');
});

// Tarif per wilayah sudah terisi di `ringkas`; yang satu ini tidak boleh ikut
// terbawa selagi tarif kurirnya belum datang.
test('selama tarif kurir belum ada, ongkir dan total kosong dan pesanan belum bisa dikirim', function () {
  const r = RENDER.pakaiKurir(dasar([{ v: 10, q: 1 }]), null, null, null);
  assert.strictEqual(r.ongkir, null);
  assert.strictEqual(r.total, null);
  assert.strictEqual(r.bolehLanjut, false);
  assert.strictEqual(RENDER.pakaiKurir(dasar([{ v: 10, q: 1 }]), { berat: 1, pilihan: [] }, null, null).ongkir, null);
});

test('stok yang kurang dan keranjang kosong tetap menahan pesanan', function () {
  assert.strictEqual(RENDER.pakaiKurir(dasar([{ v: 11, q: 3 }]), TARIF, null, null).bolehLanjut, false);
  assert.strictEqual(RENDER.pakaiKurir(dasar([]), TARIF, null, null).bolehLanjut, false);
});

test('ringkasan aslinya tidak ikut berubah', function () {
  const r = dasar([{ v: 10, q: 1 }]);
  const semula = JSON.stringify(r);
  RENDER.pakaiKurir(r, TARIF, null, null);
  assert.strictEqual(JSON.stringify(r), semula);
});

// -- Gratis ongkir --------------------------------------------------------------

test('gratis ongkir menanggung kurir termurah, yang lebih mahal bayar selisihnya', function () {
  const r = dasar([{ v: 10, q: 4 }]);   // 240.000
  const murah = RENDER.pakaiKurir(r, TARIF, null, 200000);
  assert.strictEqual(murah.ongkir.gratis, true);
  assert.strictEqual(murah.ongkir.ongkir, 0);
  assert.strictEqual(murah.ongkir.ditanggungToko, 12000);
  assert.strictEqual(murah.total, 240000);

  const cepat = RENDER.pakaiKurir(r, TARIF, 'sicepat:best', 200000);
  assert.strictEqual(cepat.ongkir.gratis, false);
  assert.strictEqual(cepat.ongkir.ongkir, 8000);
  assert.strictEqual(cepat.ongkir.ditanggungToko, 12000);
  assert.strictEqual(cepat.total, 248000);
});

test('di bawah ambang tidak ada potongan, dan ambang kosong berarti tidak ada gratis ongkir', function () {
  assert.strictEqual(RENDER.pakaiKurir(dasar([{ v: 10, q: 3 }]), TARIF, null, 200000).ongkir.ongkir, 12000);
  assert.strictEqual(RENDER.pakaiKurir(dasar([{ v: 10, q: 9 }]), TARIF, null, null).ongkir.ongkir, 12000);
});

// -- Alamat ----------------------------------------------------------------------

test('kecamatan yang dipilih dari daftar menggantikan kota, provinsi, dan kode pos', function () {
  const h = RENDER.periksaTujuan(alamat());
  assert.strictEqual(h.ok, true);
  assert.deepStrictEqual(
    [h.bersih.kecamatan, h.bersih.kota, h.bersih.provinsi, h.bersih.kode_pos],
    ['Coblong', 'Bandung', 'Jawa Barat', '40132']);
});

test('kecamatan yang diketik tapi tidak dipilih ditolak, dengan satu pesan saja', function () {
  const h = RENDER.periksaTujuan(alamat({ area_id: '', kecamatan: '', kota: '', provinsi: '', kode_pos: '' }));
  assert.strictEqual(h.ok, false);
  assert.deepStrictEqual(Object.keys(h.galat), ['area']);
});

test('provinsi di luar daftar wilayah tetap diterima: yang menentukan kurirnya', function () {
  assert.strictEqual(RENDER.periksaTujuan(alamat({ provinsi: 'Papua Pegunungan' })).ok, true);
});

test('kolom lain tetap diperiksa seperti biasa', function () {
  const h = RENDER.periksaTujuan(alamat({ telepon: '123', nama: '' }));
  assert.deepStrictEqual(Object.keys(h.galat).sort(), ['nama', 'telepon']);
});

// -- Yang dibaca pembeli dan pemilik ----------------------------------------------

test('pesan WhatsApp menyebut kurir, lama, dan kecamatannya', function () {
  const r = RENDER.pakaiKurir(dasar([{ v: 10, q: 2 }]), TARIF, 'sicepat:best', null);
  const pesan = RENDER.pesanCheckout(r, RENDER.periksaTujuan(alamat()).bersih);
  assert.match(pesan, /Ongkir SiCepat Besok Sampai Tujuan \(1 hari\): Rp20\.000/);
  assert.match(pesan, /Total: Rp140\.000/);
  assert.match(pesan, /Kec\. Coblong, Bandung, Jawa Barat 40132/);
});

test('pesan WhatsApp gratis ongkir menyebut kurir yang ditanggung toko', function () {
  const r = dasar([{ v: 10, q: 4 }]);
  const a = RENDER.periksaTujuan(alamat()).bersih;
  assert.match(RENDER.pesanCheckout(RENDER.pakaiKurir(r, TARIF, null, 200000), a),
    /Ongkir JNE Reguler \(1-2 hari\): gratis/);
  assert.match(RENDER.pesanCheckout(RENDER.pakaiKurir(r, TARIF, 'sicepat:best', 200000), a),
    /Ongkir SiCepat Besok Sampai Tujuan \(1 hari\): Rp8\.000 \(setelah gratis ongkir Rp12\.000\)/);
});

test('daftar kurir menandai yang terpilih dan menulis harga yang dibayar', function () {
  const html = RENDER.daftarKurir(TARIF, 'sicepat:best', 240000, 200000);
  assert.strictEqual((html.match(/type="radio"/g) || []).length, 2);
  assert.match(html, /value="sicepat:best" checked/);
  assert.match(html, /<s>Rp12\.000<\/s>\s*<b>Gratis<\/b>/);
  assert.match(html, /<s>Rp20\.000<\/s>\s*<b>Rp8\.000<\/b>/);
  assert.doesNotMatch(RENDER.daftarKurir(TARIF, null, 1000, null), /<s>/);
});

test('nama kurir dan daerah dari luar tidak pernah jadi HTML', function () {
  const jahat = { berat: 1, pilihan: [{ kode: 'x:"><b>', kurir: '<img src=x>', layanan: '<i>', lama: '<u>', harga: 1 }] };
  const html = RENDER.daftarKurir(jahat, null, 0, null);
  assert.doesNotMatch(html, /<img|<i>|<u>/);
  assert.match(html, /value="x:&quot;&gt;&lt;b&gt;"/);
  assert.doesNotMatch(RENDER.daftarArea([{ id: 'IDX"><b>', nama: '<script>' }]), /<script>|"><b>/);
});

test('ringkasan pesanan menghitung jumlah barang dan menyebut apa yang ditunggu', function () {
  const r = dasar([{ v: 10, q: 2 }, { v: 11, q: 1 }]);
  const belum = RENDER.ringkasanKurir(RENDER.pakaiKurir(r, null, null, null), 'pilih kecamatan dulu');
  assert.match(belum, /Subtotal \(3 barang\)/);
  assert.match(belum, /pilih kecamatan dulu/);
  assert.match(belum, /&mdash;/);
  const jadi = RENDER.ringkasanKurir(RENDER.pakaiKurir(r, TARIF, null, null), '');
  assert.match(jadi, /JNE Reguler/);
  assert.match(jadi, /Rp382\.000/);
});

// -- etalase.js memilih cara menghitung ongkir ---------------------------------------
//
// Dijalankan dengan DOM tiruan: yang diuji keputusan memakai kurir atau tarif
// wilayah, bukan kliknya.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

function halamanCheckout(jawabFungsi, simpananAwal) {
  const simpanan = Object.assign({ keranjang: JSON.stringify([{ v: 10, q: 2, g: 'Gilingan Halus' }]) }, simpananAwal);
  const kotak = { innerHTML: '', dataset: { wa: 'https://wa.me/62', ongkir: 'https://fungsi.test/ongkir' }, contains() { return false; } };
  const tanya = [];
  const ctx = {
    console, JSON, Math, Number, String, Array, Object, Promise, Set, URL, Error, setTimeout, clearTimeout, AbortController,
    RENDER,
    document: {
      hidden: false, documentElement: { dataset: {} }, activeElement: null,
      getElementById(id) { return id === 'checkout-isi' ? kotak : null; },
      querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {}
    },
    localStorage: {
      getItem(k) { return Object.prototype.hasOwnProperty.call(simpanan, k) ? simpanan[k] : null; },
      setItem(k, v) { simpanan[k] = String(v); }
    },
    fetch: async function (alamatnya, opsi) {
      if (alamatnya === '/katalog.json') {
        return { ok: true, json: async function () { return Object.assign({ zona: ZONA, gratisOngkirDari: null }, KATALOG); } };
      }
      const isi = JSON.parse(opsi.body);
      tanya.push(isi);
      return jawabFungsi(isi);
    },
    matchMedia() { return { matches: false }; }, getComputedStyle() { return {}; },
    history: { replaceState() {} }, location: { href: 'https://toko.test/checkout/' }
  };
  ctx.window = ctx;
  ctx.addEventListener = function () {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'etalase.js'), 'utf8'), ctx, { filename: 'etalase.js' });
  return { kotak, tanya };
}

const balas = function (status, isi) { return { ok: status < 400, status, json: async function () { return isi; } }; };
const tunggu = function () { return new Promise(function (r) { setTimeout(r, 30); }); };
const TERSIMPAN = { 'alamat-kirim': JSON.stringify(alamat()) };

test('fungsi ongkir belum siap atau rusak: formulir tarif wilayah yang tampil', async function () {
  const mati = [
    function () { return balas(200, { siap: false }); },
    function () { return balas(500, { pesan: 'x' }); },
    function () { throw new TypeError('Failed to fetch'); }
  ];
  for (const jawab of mati) {
    const h = halamanCheckout(jawab);
    await tunggu();
    assert.match(h.kotak.innerHTML, /id="co-provinsi"/);
    assert.match(h.kotak.innerHTML, /id="co-kode_pos"/);
    assert.doesNotMatch(h.kotak.innerHTML, /id="co-area_nama"/);
  }
});

test('fungsi ongkir siap: kotak kecamatan menggantikan kota, provinsi, dan kode pos', async function () {
  const h = halamanCheckout(function () { return balas(200, { siap: true }); });
  await tunggu();
  assert.match(h.kotak.innerHTML, /id="co-area_nama"/);
  assert.doesNotMatch(h.kotak.innerHTML, /id="co-(kota|provinsi|kode_pos)"/);
  assert.match(h.kotak.innerHTML, /pilih kecamatan dulu/);
  assert.deepStrictEqual(h.tanya.map(function (t) { return t.tugas; }), ['siap'], 'tanpa kecamatan tidak ada yang ditanyakan');
});

test('pembeli yang kembali langsung melihat ongkir ke kecamatan tersimpannya', async function () {
  const h = halamanCheckout(function (isi) { return balas(200, isi.tugas === 'siap' ? { siap: true } : TARIF); }, TERSIMPAN);
  await tunggu();
  assert.deepStrictEqual(h.tanya[1], { tugas: 'tarif', area: 'IDNP9IDNC22IDND270IDZ40132', barang: [{ v: 10, q: 2 }] });
  assert.match(h.kotak.innerHTML, /name="co-kurir" value="jne:reg" checked/);
  assert.match(h.kotak.innerHTML, /Rp132\.000/);
});

test('email kosong tidak menahan pesanan', function () {
  assert.ok(RENDER.periksaTujuan(alamat({ email: '' })).ok);
});

test('tarif kurir gagal: tarif wilayah dipakai, dan pembeli diberi tahu', async function () {
  const h = halamanCheckout(function (isi) {
    return isi.tugas === 'siap' ? balas(200, { siap: true }) : balas(502, { pesan: 'Tarif kurir belum bisa dihitung.' });
  }, TERSIMPAN);
  await tunggu();
  assert.match(h.kotak.innerHTML, /Tarif kurir belum bisa dihitung\. Untuk sementara dipakai tarif wilayah Jawa\./);
  assert.match(h.kotak.innerHTML, /Rp140\.000/);
});
