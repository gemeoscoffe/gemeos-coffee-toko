/**
 * etalase.js di halaman keranjang.
 *
 * Berkas ini jalan di peramban pembeli dan tidak dimuat harness admin, jadi
 * di sini ia dijalankan dengan DOM tiruan yang cukup untuk satu halaman --
 * keranjang. render.js yang dipakai adalah berkas yang sama dengan yang
 * dikirim ke peramban.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const RENDER = require('../public/render.js');

const KATALOG = {
  produk: [{ id: 3, nama: 'Kopi Arabika Puntang', slug: 'arabika', foto: null }],
  varian: [{ id: 6, produk_id: 3, label_ukuran: '250 g Original', harga: 66000, stok: null, berat_kirim_g: 290 }],
  zona: [],
  gratisOngkirDari: null
};

function halamanKeranjang(isiAwal) {
  const pendengar = {};
  const simpanan = { keranjang: JSON.stringify(isiAwal) };
  const kotak = {
    innerHTML: '', dataset: { wa: 'https://wa.me/6281' },
    querySelectorAll() { return []; }
  };
  const ikon = { textContent: '', hidden: false };
  const elemen = { 'keranjang-isi': kotak, 'jumlah-keranjang': ikon };

  const ctx = {
    console: console, JSON: JSON, Math: Math, Number: Number, String: String, Array: Array,
    Object: Object, Promise: Promise, Set: Set, URL: URL, setTimeout: setTimeout, clearTimeout: clearTimeout,
    RENDER: RENDER,
    document: {
      hidden: false,
      documentElement: { dataset: {} },
      getElementById(id) { return elemen[id] || null; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      addEventListener() {}
    },
    localStorage: {
      getItem(k) { return Object.prototype.hasOwnProperty.call(simpanan, k) ? simpanan[k] : null; },
      setItem(k, v) { simpanan[k] = String(v); }
    },
    fetch: async function () { return { ok: true, json: async function () { return KATALOG; } }; },
    matchMedia() { return { matches: false }; },
    getComputedStyle() { return {}; },
    history: { replaceState() {} },
    location: { href: 'https://toko.test/keranjang/' }
  };
  ctx.window = ctx;
  ctx.addEventListener = function (nama, fn) { (pendengar[nama] = pendengar[nama] || []).push(fn); };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'etalase.js'), 'utf8'), ctx,
    { filename: 'etalase.js' });
  return { pendengar: pendengar, simpanan: simpanan, kotak: kotak, ikon: ikon };
}

function tunggu() { return new Promise(function (r) { setTimeout(r, 20); }); }

test('keranjang tergambar dari isi simpanan', async function () {
  const h = halamanKeranjang([{ v: 6, q: 1, g: 'Gilingan Halus' }]);
  await tunggu();
  assert.match(h.kotak.innerHTML, /<span>1<\/span>/);
  assert.match(h.kotak.innerHTML, /Rp66\.000/);
});

// Keranjang yang diubah di tab lain dulu melempar ReferenceError di tab
// keranjang yang masih terbuka: fungsi penggambarnya dideklarasikan di dalam
// blok `if`, dan dalam mode ketat fungsi seperti itu tidak terlihat dari luar
// bloknya. Ikonnya sempat berganti, tapi daftar dan tautan WhatsApp-nya tetap
// berisi jumlah lama -- pesanan yang terkirim tidak sama dengan keranjangnya.
test('keranjang yang berubah di tab lain digambar ulang, bukan galat', async function () {
  const h = halamanKeranjang([{ v: 6, q: 1, g: 'Gilingan Halus' }]);
  await tunggu();
  h.simpanan.keranjang = JSON.stringify([{ v: 6, q: 3, g: 'Gilingan Halus' }]);
  (h.pendengar.storage || []).forEach(function (fn) { fn({ key: 'keranjang' }); });
  await tunggu();
  assert.match(h.kotak.innerHTML, /<span>3<\/span>/);
  assert.match(h.kotak.innerHTML, /Rp198\.000/);
  assert.match(h.kotak.innerHTML, /x3%20%3D%20Rp198\.000/, 'tautan WhatsApp ikut jumlah baru');
  assert.strictEqual(h.ikon.textContent, 3);
});

// ---------------------------------------------------------------------------
// Halaman produk: kartu "Atur pembelian" (2026-12-30)
// ---------------------------------------------------------------------------

function halamanProduk(isiAwal) {
  const simpanan = { keranjang: JSON.stringify(isiAwal || []) };
  const tombol = function (dataset, teks) {
    return { dataset: dataset || {}, textContent: teks || '', disabled: false, hidden: false, innerHTML: '', _klik: [],
      addEventListener(n, fn) { if (n === 'click') this._klik.push(fn); },
      klik() { this._klik.forEach(function (fn) { fn.call(this, {}); }, this); },
      querySelector() { return null; }, querySelectorAll() { return []; } };
  };
  const ukuran = tombol({ varian: '6', harga: '66000', coret: '', habis: 'false', hargaBiji: '97000', coretBiji: '110000' }, '250 g Original');
  const giling = tombol({}, 'Biji');
  const e = {
    'opsi-ukuran': Object.assign(tombol(), { querySelector() { return ukuran; } }),
    'opsi-giling': Object.assign(tombol(), { querySelector() { return giling; } })
  };
  ['harga-tampil', 'atur-varian', 'atur-subtotal', 'atur-jumlah', 'atur-kurang', 'atur-tambah', 'tambah-keranjang',
    'beli-langsung', 'tambah-kabar', 'jumlah-keranjang'].forEach(function (id) { e[id] = tombol(); });
  const ctx = {
    console: console, URL: URL, setTimeout: setTimeout, clearTimeout: clearTimeout,
    document: { hidden: false, documentElement: { dataset: {} }, getElementById(id) { return e[id] || null; },
      querySelector(s) { return /opsi-giling/.test(s) ? giling : null; }, querySelectorAll() { return []; }, addEventListener() {} },
    localStorage: { getItem(k) { return k in simpanan ? simpanan[k] : null; }, setItem(k, v) { simpanan[k] = String(v); } },
    matchMedia() { return { matches: false }; }, getComputedStyle() { return {}; }, addEventListener() {},
    location: { href: 'https://toko.test/produk/arabika/' }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'etalase.js'), 'utf8'), ctx, { filename: 'etalase.js' });
  return { e: e, ctx: ctx, giling: giling, isi: function () { return JSON.parse(simpanan.keranjang); } };
}

test('subtotal mengikuti jumlah dan aturan biji utuh, dan jumlahnya tidak turun di bawah satu', function () {
  const h = halamanProduk();
  h.e['atur-tambah'].klik(); h.e['atur-tambah'].klik();
  assert.strictEqual(h.e['atur-subtotal'].textContent, 'Rp291.000', '3 x harga Premium');
  h.giling.textContent = 'Gilingan Halus';
  h.e['atur-kurang'].klik();
  assert.strictEqual(h.e['atur-subtotal'].textContent, 'Rp132.000', '2 x harga Original');
  h.e['atur-kurang'].klik(); h.e['atur-kurang'].klik();
  assert.strictEqual(h.e['atur-jumlah'].textContent, 1);
  assert.strictEqual(h.e['atur-kurang'].disabled, true);
});

test('+ Keranjang menambah sebanyak jumlahnya', function () {
  const h = halamanProduk([{ v: 6, q: 1, g: 'Biji' }]);
  h.e['atur-tambah'].klik();
  h.e['tambah-keranjang'].klik();
  assert.deepStrictEqual(h.isi(), [{ v: 6, q: 3, g: 'Biji' }]);
});

// Pembeli yang sudah menekan + Keranjang lalu menekan Beli Langsung ingin
// melanjutkan, bukan membeli dua kali lipat.
test('Beli Langsung sesudah + Keranjang tidak menggandakan jumlahnya', function () {
  const h = halamanProduk();
  h.e['atur-tambah'].klik();
  h.e['tambah-keranjang'].klik();
  h.e['beli-langsung'].klik();
  assert.deepStrictEqual(h.isi(), [{ v: 6, q: 2, g: 'Biji' }]);
  assert.strictEqual(h.ctx.location.href, '/keranjang/');
});

test('harga coret mengikuti yang ditagih: milik Premium saat biji, milik Original saat digiling', function () {
  const h = halamanProduk();
  h.ctx.perbaruiHargaProduk();
  assert.match(h.e['harga-tampil'].innerHTML, /Rp97\.000<\/b><s>Rp110\.000<\/s>/);
  h.giling.textContent = 'Gilingan Halus';
  h.ctx.perbaruiHargaProduk();
  assert.doesNotMatch(h.e['harga-tampil'].innerHTML, /<s>/);
});
