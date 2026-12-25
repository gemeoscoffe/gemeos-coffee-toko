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
