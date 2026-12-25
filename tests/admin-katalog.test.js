/**
 * Halaman /admin: slug, pilihan gilingan, tampilan stok, tabel varian, foto.
 *
 * Yang diuji di sini adalah bagian yang menentukan apa yang pembeli lihat, dan
 * yang salahnya tidak berbunyi: slug yang berubah diam-diam memindahkan alamat
 * produk, dan stok "belum ada resep" yang tertulis "habis" menyembunyikan
 * produk yang sebenarnya siap dijual.
 */

const test = require('node:test');
const assert = require('node:assert');
const { buatContextAdmin, ambil, pasang } = require('./harness');

const ctx = buatContextAdmin();
const tokoSlug = ambil(ctx, 'tokoSlug');
const tokoStokSel = ambil(ctx, 'tokoStokSel');
const tokoStokTerendah = ambil(ctx, 'tokoStokTerendah');
const renderTokoVarianTable = ambil(ctx, 'renderTokoVarianTable');
const tokoDaftarGiling = ambil(ctx, 'tokoDaftarGiling');
const renderTokoFotoList = ambil(ctx, 'renderTokoFotoList');
const tokoKategoriDari = ambil(ctx, 'tokoKategoriDari');
const tokoProdukDiKategori = ambil(ctx, 'tokoProdukDiKategori');
const tokoKategoriSel = ambil(ctx, 'tokoKategoriSel');

function varian(isi) {
  return Object.assign({
    id: 1, produk_id: 1, sku: '30200', label_ukuran: '200 g', label_giling: null,
    berat_g: 200, berat_kirim_g: 240, harga: 65000, harga_coret: null, stok: null, aktif: true
  }, isi);
}

test('slug hanya huruf kecil, angka dan tanda hubung', function() {
  assert.strictEqual(tokoSlug('Arabika Semiwash'), 'arabika-semiwash');
  assert.strictEqual(tokoSlug('House Blend 200g (Original)'), 'house-blend-200g-original');
  assert.strictEqual(tokoSlug('  Kopi   Drip  Bag  '), 'kopi-drip-bag');
  assert.strictEqual(tokoSlug('Kopi & Susu / Gula Aren'), 'kopi-susu-gula-aren');
});

test('slug tidak pernah diawali atau diakhiri tanda hubung', function() {
  assert.strictEqual(tokoSlug('---Arabika---'), 'arabika');
  assert.strictEqual(tokoSlug('!!!'), '');
  assert.strictEqual(tokoSlug(null), '');
});

test('slug dipotong 60 karakter tanpa menyisakan tanda hubung di ujung', function() {
  assert.strictEqual(tokoSlug('a'.repeat(80)).length, 60);

  // Potongannya jatuh tepat di tanda hubung: 'aaaa...a bbb' dengan spasi di
  // karakter ke-61 menghasilkan slug yang berakhir dengan '-' kalau tidak
  // dirapikan lagi setelah dipotong.
  const jatuhDiTandaHubung = tokoSlug('a'.repeat(60) + ' bbb');
  assert.ok(!jatuhDiTandaHubung.endsWith('-'), 'slug tidak boleh berakhir dengan tanda hubung');
});

// null berarti "tidak dibatasi", bukan nol. Kalau keduanya tertulis sama,
// varian yang sebenarnya selalu bisa dipesan akan terlihat habis.
test('stok tak dibatasi dibedakan dari stok nol', function() {
  assert.match(tokoStokSel(null), /tidak dibatasi/);
  assert.match(tokoStokSel(undefined), /tidak dibatasi/);
  assert.match(tokoStokSel(0), /habis/);
  assert.match(tokoStokSel(12), /12 unit/);
});

// Stok negatif tidak seharusnya ada, tapi kalau sampai muncul harus terbaca
// habis, bukan "-3 unit".
test('stok negatif terbaca habis', function() {
  assert.match(tokoStokSel(-3), /habis/);
});

test('stok terendah mengabaikan varian yang tidak dibatasi', function() {
  pasang(ctx, 'TOKO_VARIAN', [
    varian({ id: 1, stok: 8 }), varian({ id: 2, stok: null }), varian({ id: 3, stok: 3 })
  ]);
  assert.strictEqual(tokoStokTerendah(1), 3);
});

test('stok terendah null kalau tidak satu pun varian dibatasi', function() {
  pasang(ctx, 'TOKO_VARIAN', [varian({ id: 1, stok: null }), varian({ id: 2, stok: null })]);
  assert.strictEqual(tokoStokTerendah(1), null);
});

test('nol tetap terbaca sebagai stok terendah, bukan dianggap kosong', function() {
  pasang(ctx, 'TOKO_VARIAN', [varian({ id: 1, stok: 0 }), varian({ id: 2, stok: 5 })]);
  assert.strictEqual(tokoStokTerendah(1), 0);
});

test('produk tanpa varian memberi tahu kenapa belum bisa ditampilkan', function() {
  pasang(ctx, 'TOKO_VARIAN', []);
  const html = renderTokoVarianTable({ id: 1 });
  assert.match(html, /Belum ada varian/);
  assert.match(html, /tidak bisa ditampilkan di toko/);
});

// Gilingan bukan sumbu varian: SKU, harga dan stoknya sama untuk semua
// gilingan, jadi pilihannya milik produk dan tidak boleh melipatgandakan baris
// varian.
test('daftar gilingan dirapikan dan duplikatnya dibuang', function() {
  assert.deepStrictEqual(
    Array.from(tokoDaftarGiling('Biji, Gilingan Kasar , Gilingan Sedang,Gilingan Halus')),
    ['Biji', 'Gilingan Kasar', 'Gilingan Sedang', 'Gilingan Halus']
  );
  assert.deepStrictEqual(Array.from(tokoDaftarGiling('Biji, biji, Biji')), ['Biji', 'biji']);
  assert.deepStrictEqual(Array.from(tokoDaftarGiling('  ,  , ')), []);
  assert.deepStrictEqual(Array.from(tokoDaftarGiling(null)), []);
});

test('urutan gilingan ikut urutan ketik, karena yang pertama jadi pilihan awal', function() {
  assert.deepStrictEqual(Array.from(tokoDaftarGiling('Gilingan Halus, Biji')), ['Gilingan Halus', 'Biji']);
});

// Semua kolom varian disunting langsung di tabelnya, jadi yang diuji adalah isi
// kotaknya. `harga_coret` kosong harus benar-benar kosong: nol di sana berarti
// harga sebelum diskon nol rupiah, dan toko akan mencoret harga aslinya dengan
// itu.
test('kotak harga coret kosong kalau varian tidak sedang diskon', function() {
  pasang(ctx, 'TOKO_VARIAN', [varian({ id: 1, harga: 38000, harga_coret: 42000 })]);
  assert.match(renderTokoVarianTable({ id: 1 }), /data-kolom="harga_coret" value="42000"/);

  pasang(ctx, 'TOKO_VARIAN', [varian({ id: 1, harga: 38000, harga_coret: null })]);
  assert.match(renderTokoVarianTable({ id: 1 }), /data-kolom="harga_coret" value=""/);
});

// Sebelum ini hanya stok dan aktif yang bisa diubah dari tabel; sisanya berarti
// hapus lalu tambah ulang, yang membuang stok dan urutan varian itu.
test('tiap kolom varian punya kotak isian yang menyebut kolomnya', function() {
  pasang(ctx, 'TOKO_VARIAN', [varian({ id: 7, sku: '11250', label_ukuran: '250 g Premium', urutan: 6 })]);
  const html = renderTokoVarianTable({ id: 1 });

  ['urutan', 'sku', 'label_ukuran', 'berat_g', 'berat_kirim_g', 'harga', 'harga_coret'].forEach(function(kolom) {
    assert.match(html, new RegExp('data-id="7" data-kolom="' + kolom + '"'),
      'kolom ' + kolom + ' harus bisa disunting');
  });
  assert.match(html, /data-kolom="sku" value="11250"/);
  assert.match(html, /data-kolom="label_ukuran" value="250 g Premium"/);
});

// Label ukuran diketik pemilik, dan tanda kutip di dalamnya akan menutup
// atribut `value` lebih awal -- barisnya rusak dan sisanya bocor jadi HTML.
test('teks varian yang memuat tanda kutip tidak merusak kotak isiannya', function() {
  pasang(ctx, 'TOKO_VARIAN', [varian({ id: 1, label_ukuran: '200 g "spesial"' })]);
  const html = renderTokoVarianTable({ id: 1 });
  assert.match(html, /value="200 g &quot;spesial&quot;"/);
  assert.doesNotMatch(html, /value="200 g "spesial""/);
});

// Stok diketik langsung di tabel, jadi yang harus benar adalah isi kotaknya:
// angka kalau dibatasi, kosong kalau tidak -- bukan "0" yang berarti habis.
test('kotak stok kosong untuk varian yang tidak dibatasi', function() {
  pasang(ctx, 'TOKO_VARIAN', [varian({ id: 1, stok: null })]);
  assert.match(renderTokoVarianTable({ id: 1 }), /class="toko-v-stok"[^>]*value=""/);
});

test('kotak stok berisi angkanya untuk varian yang dibatasi', function() {
  pasang(ctx, 'TOKO_VARIAN', [varian({ id: 1, stok: 0 }), varian({ id: 2, stok: 7 })]);
  const html = renderTokoVarianTable({ id: 1 });
  assert.match(html, /value="0"/);
  assert.match(html, /value="7"/);
});

// Foto pertama yang jadi gambar utama adalah aturan yang dipakai toko juga,
// jadi labelnya di sini harus menunjuk foto yang sama.
test('foto pertama ditandai sebagai gambar utama', function() {
  pasang(ctx, 'TOKO_FOTO', [
    { id: 1, produk_id: 1, path: '1/a.jpg', urutan: 0 },
    { id: 2, produk_id: 1, path: '1/b.jpg', urutan: 1 }
  ]);
  const html = renderTokoFotoList({ id: 1 });
  assert.match(html, /Gambar utama/);
  assert.match(html, /Foto 2/);
  assert.strictEqual((html.match(/Gambar utama/g) || []).length, 1);
});

test('produk tanpa foto tidak menampilkan grid kosong', function() {
  pasang(ctx, 'TOKO_FOTO', []);
  assert.match(renderTokoFotoList({ id: 1 }), /Belum ada foto/);
});

// Kategori punya tabelnya sendiri sejak migrasi 0046, dan hubungannya banyak-
// ke-banyak. Yang diuji di sini bagian yang tidak berbunyi kalau salah: produk
// yang tidak masuk kategori mana pun hilang dari semua tombol filter tanpa ada
// yang memberitahu, dan itu hanya terlihat dari daftar produk di /admin.
test('kategori sebuah produk mengikuti urutan yang ditentukan pemilik', function() {
  pasang(ctx, 'TOKO_KATEGORI', [
    { id: 1, nama: 'Specialty', urutan: 20, aktif: true },
    { id: 2, nama: 'Commodity Blend', urutan: 10, aktif: true }
  ]);
  pasang(ctx, 'TOKO_PK', [
    { produk_id: 7, kategori_id: 1 },
    { produk_id: 7, kategori_id: 2 }
  ]);
  assert.deepStrictEqual(
    Array.from(tokoKategoriDari(7)).map(function(k) { return k.nama; }),
    ['Specialty', 'Commodity Blend']);
});

test('produk tanpa kategori ditandai, bukan dibiarkan kosong', function() {
  pasang(ctx, 'TOKO_KATEGORI', [{ id: 1, nama: 'Specialty', urutan: 10, aktif: true }]);
  pasang(ctx, 'TOKO_PK', []);
  assert.match(tokoKategoriSel(7), /belum ada/);
});

test('produk di beberapa kategori disebut semuanya', function() {
  pasang(ctx, 'TOKO_KATEGORI', [
    { id: 1, nama: 'Specialty', urutan: 10, aktif: true },
    { id: 2, nama: 'New Release', urutan: 20, aktif: true }
  ]);
  pasang(ctx, 'TOKO_PK', [{ produk_id: 7, kategori_id: 1 }, { produk_id: 7, kategori_id: 2 }]);
  assert.strictEqual(tokoKategoriSel(7), 'Specialty, New Release');
});

test('jumlah produk per kategori dihitung dari baris penghubung', function() {
  pasang(ctx, 'TOKO_KATEGORI', [{ id: 1, nama: 'Specialty', urutan: 10, aktif: true }]);
  pasang(ctx, 'TOKO_PK', [
    { produk_id: 7, kategori_id: 1 },
    { produk_id: 8, kategori_id: 1 },
    { produk_id: 9, kategori_id: 2 }
  ]);
  assert.strictEqual(tokoProdukDiKategori(1), 2);
  assert.strictEqual(tokoProdukDiKategori(99), 0);
});

// ---------------------------------------------------------------------------
// Tampilan (2026-12-24)
//
// Di wadah yang sempit -- HP, atau panel Kelola di layar laptop -- stylesheet
// menggambar tabel sebagai tumpukan kartu, dan nama kolomnya pindah ke samping
// tiap isian lewat `data-label`. Sel yang lupa membawanya tetap tampil, hanya
// tanpa keterangan: angka 240 di HP tidak lagi jelas berat kirim atau harga.
// Salah semacam itu tidak berbunyi, jadi dijaga di sini.
// ---------------------------------------------------------------------------

function selTanpaLabel(html) {
  return (html.match(/<td\b[^>]*>/g) || []).filter(function(td) { return !/data-label="/.test(td); });
}

function isiProduk() {
  pasang(ctx, 'TOKO_PRODUK', [
    { id: 1, nama: 'Kopi Arabika', slug: 'kopi-arabika', aktif: true, sorot: false },
    { id: 2, nama: 'Kopi Robusta', slug: 'kopi-robusta', aktif: false, sorot: true }
  ]);
  pasang(ctx, 'TOKO_VARIAN', [varian({ id: 1, produk_id: 1, stok: 3 })]);
  pasang(ctx, 'TOKO_FOTO', [{ id: 9, produk_id: 1, path: '1/a.jpg', urutan: 0 }]);
  pasang(ctx, 'TOKO_KATEGORI', [{ id: 5, nama: 'Arabika', slug: 'arabika', urutan: 1, aktif: true }]);
  pasang(ctx, 'TOKO_PK', [{ produk_id: 1, kategori_id: 5 }]);
  pasang(ctx, 'TOKO_PILIH', null);
}

function htmlTabelProduk() {
  ambil(ctx, 'renderTokoProduk')();
  return ctx.document.getElementById('toko-produk-table').innerHTML;
}

function htmlTabelKategori() {
  ambil(ctx, 'renderTokoKategori')();
  return ctx.document.getElementById('toko-kat-table').innerHTML;
}

test('tiap sel tabel varian membawa nama kolomnya', function() {
  pasang(ctx, 'TOKO_VARIAN', [varian({ id: 1 }), varian({ id: 2, harga_coret: 70000 })]);
  const html = renderTokoVarianTable({ id: 1 });
  assert.ok((html.match(/<td\b/g) || []).length >= 20, 'dua baris varian, sepuluh kolom');
  assert.deepStrictEqual(selTanpaLabel(html), []);
  assert.match(html, /data-label="Harga coret"/);
  assert.match(html, /data-label="Berat kirim \(g\)"/);
});

test('tiap sel tabel produk dan kategori membawa nama kolomnya', function() {
  isiProduk();
  const produk = htmlTabelProduk();
  assert.match(produk, /<td\b/);
  assert.deepStrictEqual(selTanpaLabel(produk), []);

  const kategori = htmlTabelKategori();
  assert.match(kategori, /<td\b/);
  assert.deepStrictEqual(selTanpaLabel(kategori), []);
});

// Hapus di sebelah Kelola dulu tampil persis sama dengannya: yang satu membuka
// panel, yang satu membuang produk beserta varian dan fotonya.
test('tombol yang menghapus ditandai berbeda dari tombol biasa', function() {
  isiProduk();
  assert.match(renderTokoVarianTable({ id: 1 }), /class="[^"]*\bbtn-hapus\b[^"]*\btoko-v-del\b/);
  assert.match(renderTokoFotoList({ id: 1 }), /class="[^"]*\bbtn-hapus\b[^"]*\btoko-f-del\b/);

  const produk = htmlTabelProduk();
  assert.match(produk, /class="[^"]*\bbtn-hapus\b[^"]*\btoko-hapus\b/);
  assert.doesNotMatch(produk, /class="[^"]*\bbtn-hapus\b[^"]*\btoko-kelola\b/);

  assert.match(htmlTabelKategori(), /class="[^"]*\bbtn-hapus\b[^"]*\bkat-hapus\b/);
});

// Menekan Kelola lagi di baris yang sama menutup panelnya; tombolnya harus
// mengatakan itu, bukan tetap bertuliskan Kelola.
test('tombol Kelola di baris yang sedang dibuka berganti jadi Tutup', function() {
  isiProduk();
  pasang(ctx, 'TOKO_PILIH', 2);
  const html = htmlTabelProduk();
  assert.match(html, /data-id="1">Kelola</);
  assert.match(html, /data-id="2">Tutup</);
  pasang(ctx, 'TOKO_PILIH', null);
});

// Formulir Tambah Varian dulu tidak memeriksa harga coret sama sekali, padahal
// suntingan di tabel sudah menolaknya sejak 21 Agustus. Varian baru bisa
// langsung tersimpan dengan harga coret di bawah harga jual -- toko lalu
// menampilkan harga asli dicoret angka yang lebih kecil.
function isiFormVarian(isi) {
  Object.keys(isi).forEach(function(k) { ctx.document.getElementById('toko-v-' + k).value = isi[k]; });
}

test('varian baru dengan harga coret tidak lebih tinggi dari harga jual ditolak sebelum disimpan', async function() {
  const tulis = [];
  ctx.sbWrite = async function() { tulis.push(Array.from(arguments)); return [{}]; };
  ctx.loadTokoPage = async function() {};
  pasang(ctx, 'TOKO_VARIAN', []);
  const status = ctx.document.getElementById('toko-v-status');

  isiFormVarian({ sku: '99999', ukuran: '999 g', berat: '200', beratkirim: '240', harga: '66000', coret: '50000', stok: '' });
  await ambil(ctx, 'tambahTokoVarian')(1);
  assert.strictEqual(tulis.length, 0, 'tidak boleh ada yang ditulis');
  assert.match(status.textContent, /Harga coret harus lebih tinggi/);

  isiFormVarian({ coret: '66000' });
  await ambil(ctx, 'tambahTokoVarian')(1);
  assert.strictEqual(tulis.length, 0, 'sama dengan harga jual juga bukan diskon');
});

test('varian baru dengan harga coret yang sah, atau tanpa harga coret, tetap tersimpan', async function() {
  const tulis = [];
  ctx.sbWrite = async function() { tulis.push(Array.from(arguments)); return [{}]; };
  ctx.loadTokoPage = async function() {};
  pasang(ctx, 'TOKO_VARIAN', []);

  isiFormVarian({ sku: '99999', ukuran: '999 g', berat: '200', beratkirim: '240', harga: '66000', coret: '70000', stok: '' });
  await ambil(ctx, 'tambahTokoVarian')(1);
  isiFormVarian({ sku: '99998', ukuran: '998 g', berat: '200', beratkirim: '240', harga: '66000', coret: '', stok: '' });
  await ambil(ctx, 'tambahTokoVarian')(1);

  assert.strictEqual(tulis.length, 2);
  assert.strictEqual(tulis[0][3].harga_coret, 70000);
  assert.strictEqual(tulis[1][3].harga_coret, null);
});
