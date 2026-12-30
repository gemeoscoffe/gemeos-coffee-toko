/**
 * Menu Diskon & Promo di /admin.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { buatContext, ambil, pasang } = require('./harness');

const ctx = buatContext(['render.js', 'admin-katalog.js', 'admin-diskon.js']);
const periksaPromo = ambil(ctx, 'periksaPromo');
const sisaTertipis = ambil(ctx, 'sisaTertipis');

function promo(isi) {
  return Object.assign({ id: 1, jenis: 'potongan', persen: 5, minimal: null, kategori_id: null, produk_id: null,
    tulisan: null, mulai: null, selesai: null, aktif: true }, isi || {});
}

pasang(ctx, 'TOKO_PRODUK', [{ id: 1, nama: 'Kopi Arabika', slug: 'arabika' }, { id: 2, nama: 'House Blend', slug: 'house' }]);
pasang(ctx, 'TOKO_VARIAN', [
  { id: 10, produk_id: 1, sku: 'A', label_ukuran: '200 g', harga: 58000, aktif: true, berat_g: 200, berat_kirim_g: 240, urutan: 0, stok: null },
  { id: 11, produk_id: 2, sku: 'B', label_ukuran: '1 kg', harga: 180000, aktif: true, berat_g: 1000, berat_kirim_g: 1080, urutan: 0, stok: null }
]);
pasang(ctx, 'TOKO_KATEGORI', [{ id: 5, nama: 'Specialty', slug: 'specialty' }]);
pasang(ctx, 'TOKO_PK', [{ produk_id: 1, kategori_id: 5 }]);
pasang(ctx, 'DISKON_HPP', { A: 35300, B: 143500 });

test('angka yang tidak masuk akal ditolak sebelum disimpan', function () {
  assert.strictEqual(periksaPromo(promo()), null);
  assert.match(periksaPromo(promo({ persen: 0 })), /potongan/i);
  assert.match(periksaPromo(promo({ persen: 95 })), /90/);
  assert.match(periksaPromo(promo({ persen: null })), /potongan/i);
  assert.match(periksaPromo(promo({ jenis: 'gratis_ongkir', persen: null, minimal: 0 })), /minimal/i);
  assert.strictEqual(periksaPromo(promo({ jenis: 'gratis_ongkir', persen: null, minimal: 150000 })), null);
  assert.match(periksaPromo(promo({ mulai: '2027-01-10', selesai: '2027-01-01' })), /tanggal/i);
});

// Diskon 20% di House Blend 1 kg menyisakan Rp500, dan 25% sudah rugi. Angkanya
// harus terlihat di tempat persennya diketik.
test('sisa di atas modal yang paling tipis dihitung, dan yang rugi disebut', function () {
  assert.deepStrictEqual(Object.assign({}, sisaTertipis(promo({ persen: 20 }))),
    { nama: 'House Blend 1 kg', sisa: 500, rugi: 0, tanpaModal: 0 });
  const rugi = sisaTertipis(promo({ persen: 25 }));
  assert.strictEqual(rugi.rugi, 1);
  assert.strictEqual(rugi.sisa, -8500);
  assert.strictEqual(sisaTertipis(promo({ persen: 5, kategori_id: 5 })).nama, 'Kopi Arabika 200 g');
});

test('daftar promo memuat isian, sasaran, statusnya, dan peringatan rugi', function () {
  pasang(ctx, 'DISKON', [promo({ persen: 25 }), promo({ id: 2, jenis: 'gratis_ongkir', persen: null, minimal: 150000, aktif: false })]);
  ambil(ctx, 'renderDiskon')();
  const potongan = ctx.document.getElementById('diskon-potongan').innerHTML;
  const ongkir = ctx.document.getElementById('diskon-ongkir').innerHTML;
  assert.match(potongan, /data-id="1" data-kolom="persen"[^>]*value="25"/);
  assert.match(potongan, /<option value="k:5">Kategori Specialty/);
  assert.match(potongan, /class="peringatan[^"]*">Rugi di 1 ukuran/);
  assert.match(potongan, /placeholder="Diskon 25% semua kopi"/);
  assert.match(potongan, /Berjalan/);
  assert.match(ongkir, /data-id="2" data-kolom="minimal"[^>]*value="150000"/);
  assert.match(ongkir, /Mati/);
  assert.doesNotMatch(ongkir, /data-kolom="sasaran"/);
  assert.match(ctx.document.getElementById('diskon-tampil').innerHTML, /Diskon 25% semua kopi/);
  assert.doesNotMatch(ctx.document.getElementById('diskon-tampil').innerHTML, /Gratis ongkir/);
});

test('sasaran disimpan sebagai satu kolom saja, yang lain dikosongkan', async function () {
  const tulis = [];
  ctx.sbWrite = async function () { tulis.push(Array.from(arguments)); return [{}]; };
  ctx.loadDiskonPage = async function () {};
  pasang(ctx, 'DISKON', [promo({ kategori_id: 5 })]);
  await ambil(ctx, 'simpanKolomPromo')(1, 'sasaran', 'p:2');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(tulis[0])), ['PATCH', 'web_diskon', 'id=eq.1', { kategori_id: null, produk_id: 2 }]);
  await ambil(ctx, 'simpanKolomPromo')(1, 'persen', '95');
  assert.strictEqual(tulis.length, 1, 'angka yang ditolak tidak ditulis');
  await ambil(ctx, 'simpanKolomPromo')(1, 'tulisan', '  ');
  assert.strictEqual(tulis[1][3].tulisan, null);
});

test('tabel varian menyebut harga di toko kalau sedang diskon, dan tidak lagi punya harga coret', function () {
  pasang(ctx, 'DISKON', [promo()]);
  const tabel = ambil(ctx, 'renderTokoVarianTable')({ id: 1 });
  assert.match(tabel, /di toko Rp55\.100/);
  assert.doesNotMatch(tabel, /coret/i);
  pasang(ctx, 'DISKON', []);
  assert.doesNotMatch(ambil(ctx, 'renderTokoVarianTable')({ id: 1 }), /di toko/);
});

test('menu Diskon & Promo ada, dan gratis ongkir hanya diatur di sana', function () {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');
  ['nav-diskon', 'page-diskon', 'diskon-potongan', 'diskon-ongkir', 'diskon-tampil'].forEach(function (id) {
    assert.match(html, new RegExp('id="' + id + '"'));
  });
  assert.doesNotMatch(html, /ongkir-gratis/);
  assert.ok(html.indexOf('src="render.js"') < html.indexOf('src="admin-diskon.js"'));
});

// Yang disembunyikan pemilik dibuang sebelum toko dibangun, jadi promonya juga
// tidak tampil. Pratinjau yang tetap menyebutnya menjanjikan yang tidak terjadi.
test('pratinjau tulisan mengikuti toko: produk tersembunyi dan promo yang kalah tidak disebut', function () {
  const semula = ambil(ctx, 'TOKO_PRODUK');
  pasang(ctx, 'TOKO_PRODUK', [{ id: 1, nama: 'Kopi Arabika', slug: 'arabika' }, { id: 2, nama: 'House Blend', slug: 'house', aktif: false }]);
  pasang(ctx, 'DISKON', [promo({ id: 1, persen: 5 }), promo({ id: 2, persen: 10, produk_id: 2 })]);
  ambil(ctx, 'renderDiskon')();
  const tampil = ctx.document.getElementById('diskon-tampil').innerHTML;
  const daftar = ctx.document.getElementById('diskon-potongan').innerHTML;
  assert.match(tampil, /Diskon 5% semua kopi/);
  assert.doesNotMatch(tampil, /House Blend/);
  assert.strictEqual((daftar.match(/Tidak tampil di toko/g) || []).length, 1, 'yang tidak tampil diberi tahu alasannya');
  pasang(ctx, 'TOKO_PRODUK', semula);
});

test('halaman Diskon digambar ulang tiap dibuka, supaya untungnya memakai harga terbaru', function () {
  const kode = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin-nav.js'), 'utf8');
  assert.match(kode, /segarkanDiskon/);
  pasang(ctx, 'DISKON', [promo({ persen: 5 })]);
  pasang(ctx, 'DISKON_DIMUAT', true);
  ambil(ctx, 'segarkanDiskon')();
  assert.match(ctx.document.getElementById('diskon-potongan').innerHTML, /sisa Rp ?19\.800/);
  ambil(ctx, 'TOKO_VARIAN')[0].harga = 38000;
  ambil(ctx, 'segarkanDiskon')();
  assert.match(ctx.document.getElementById('diskon-potongan').innerHTML, /sisa Rp ?800/);
  ambil(ctx, 'TOKO_VARIAN')[0].harga = 58000;
});
