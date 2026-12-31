/**
 * Tampilan toko sejak 30 Desember 2026: susunan ala marketplace.
 *
 * Yang dijaga di sini bukan warnanya -- itu dilihat di peramban -- melainkan
 * hal yang salahnya tidak berbunyi: bagian yang hilang dari halaman depan,
 * jumlah produk yang tidak cocok dengan isi kategorinya, baris yang sudah
 * disembunyikan pemilik tapi tetap tayang, dan angka yang tidak berasal dari
 * data.
 */

const test = require('node:test');
const assert = require('node:assert');
const RENDER = require('../public/render.js');
const KONTEN = require('../konten.js');

function produk(id, slug, nama, isi) {
  return Object.assign({ id: id, slug: slug, nama: nama, origin: 'Gunung Puntang', proses: null, roast: null,
    altitude: null, varietas: null, catatan_rasa: null, ringkas: null, deskripsi: null,
    opsi_giling: ['Biji', 'Gilingan Halus'], sorot: false }, isi || {});
}

function data(ubah) {
  return Object.assign({
    basisFoto: 'https://contoh/produk',
    seksi: [],
    produk: [produk(1, 'arabika', 'Kopi Arabika'), produk(2, 'semiwash', 'Kopi Semiwash'), produk(3, 'robusta', 'Kopi Robusta')],
    varian: [
      { id: 10, produk_id: 1, label_ukuran: '200 g', harga: 58000, harga_coret: null, stok: null },
      { id: 11, produk_id: 1, label_ukuran: '1 kg', harga: 180000, harga_coret: null, stok: null },
      { id: 12, produk_id: 2, label_ukuran: '100 g', harga: 39000, harga_coret: null, stok: null },
      { id: 13, produk_id: 3, label_ukuran: '200 g', harga: 47000, harga_coret: null, stok: null }
    ],
    foto: [
      { id: 1, produk_id: 1, path: '1/a', urutan: 0, lebar_tersedia: [400, 800] },
      { id: 2, produk_id: 2, path: '2/a', urutan: 0, lebar_tersedia: [400, 800] },
      { id: 3, produk_id: 3, path: '3/a', urutan: 0, lebar_tersedia: [400, 800] }
    ],
    kategori: [
      { id: 1, nama: 'Specialty', slug: 'specialty', urutan: 1, aktif: true },
      { id: 2, nama: 'Arabika', slug: 'arabika', urutan: 2, aktif: true },
      { id: 3, nama: 'Robusta', slug: 'robusta-puntang', urutan: 3, aktif: true },
      { id: 4, nama: 'Kosong', slug: 'kosong', urutan: 4, aktif: true }
    ],
    produkKategori: [
      { produk_id: 1, kategori_id: 1 }, { produk_id: 1, kategori_id: 2 }, { produk_id: 2, kategori_id: 2 },
      { produk_id: 3, kategori_id: 3 }
    ],
    kenapa: KONTEN.kenapa,
    artikel: KONTEN.artikel
  }, ubah || {});
}

function seksi(isi) {
  return Object.assign({ id: 1, halaman: 'home', blok: 'spanduk', urutan: 1, aktif: true, judul: null, subjudul: null,
    teks: null, tombol_label: null, tombol_url: null, foto_path: null, foto_lebar: null }, isi);
}

const hitung = function (html, re) { return (html.match(re) || []).length; };

// --- Halaman depan ---------------------------------------------------------

test('halaman depan memuat semua bagian menurut urutannya', function () {
  const html = RENDER.beranda(data({ seksi: [
    seksi({ blok: 'hero', judul: 'GEMEOS COFFEE' }),
    seksi({ blok: 'cerita', judul: 'Cerita kami', teks: 'Lahir 2024.' })
  ] }));
  const letak = ['class="spanduk-utama', 'class="ktg"', 'class="semua"', 'class="kb"', 'class="kg"', 'class="artikel"', 'class="cerita-gelap"']
    .map(function (x) { return html.indexOf(x); });
  letak.forEach(function (x, i) { assert.ok(x !== -1, 'bagian ke-' + (i + 1) + ' hilang'); });
  assert.deepStrictEqual(letak.slice().sort(function (a, b) { return a - b; }), letak);
  assert.strictEqual(hitung(html, /<h1[ >]/g), 1, 'satu h1, milik slide pertama');
});

test('slide pertama memakai tulisan dan foto hero pemilik, lalu kedua jenis spanduk menyusul', function () {
  const html = RENDER.beranda(data({ seksi: [
    seksi({ blok: 'spanduk-geser', urutan: 1, judul: 'Geser', foto_path: 's/3', foto_lebar: [400, 800], tombol_url: '/shop/' }),
    seksi({ blok: 'spanduk', urutan: 1, judul: 'Utama', foto_path: 's/2', foto_lebar: [400, 800] }),
    seksi({ blok: 'spanduk', urutan: 2, judul: 'Tanpa foto' }),
    seksi({ blok: 'hero', judul: 'GEMEOS COFFEE', teks: 'Make Your Story', foto_path: 's/1', foto_lebar: [400, 800],
      video_path: 's/1/v.mp4' })
  ] }));
  assert.match(html, /<h1>GEMEOS COFFEE<\/h1>/);
  assert.match(html, /Make Your Story/);
  const i = ['s/1-', 's/2-', 's/3-'].map(function (x) { return html.indexOf(x); });
  assert.ok(i[0] !== -1 && i[0] < i[1] && i[1] < i[2], 'hero, spanduk, spanduk bergulir');
  assert.match(html, /<a class="slide" href="\/shop\/"><img[^>]*alt="Geser"/);
  assert.doesNotMatch(html, /Tanpa foto/);
  assert.doesNotMatch(html, /<video/, 'video 8 MB tidak lagi diunduh tiap halaman depan dibuka');
});

test('foto slide pertama dimuat segera, sisanya menunggu', function () {
  const html = RENDER.spandukUtama(data({ seksi: [
    seksi({ blok: 'hero', judul: 'A', foto_path: 's/1', foto_lebar: [400, 800] }),
    seksi({ blok: 'spanduk', foto_path: 's/2', foto_lebar: [400, 800] }),
    seksi({ blok: 'spanduk', urutan: 2, foto_path: 's/3', foto_lebar: [400, 800] })
  ] }));
  const img = html.match(/<img[^>]*>/g);
  assert.match(img[0], /fetchpriority="high"/);
  assert.doesNotMatch(img[0], /loading="lazy"/);
  assert.match(img[2], /loading="lazy"/);
});

test('deretan kategori hanya memuat kategori yang ada isinya, ke alamatnya sendiri', function () {
  const html = RENDER.kategoriBeranda(data());
  assert.match(html, /href="\/kategori\/robusta-puntang\/"/);
  assert.match(html, /href="\/shop\/"/);
  assert.doesNotMatch(html, /\/kategori\/kosong\//);
});

test('kartu kategori mendahulukan foto yang berbeda dan menyebut jumlah yang benar', function () {
  const d = data();
  const pilih = RENDER.kartuKategori(d);
  assert.deepStrictEqual(pilih.map(function (x) { return x.kategori.slug + ':' + x.jumlah; }),
    ['specialty:1', 'arabika:2', 'robusta-puntang:1']);
  assert.strictEqual(new Set(pilih.map(function (x) { return x.produk.id; })).size, 3, 'tiga kartu, tiga foto');
  assert.match(RENDER.beranda(d), /2 produk/);
});

test('alasan bawaan tampil bersama alasan yang ditulis pemilik; yang disembunyikan tidak ikut', function () {
  const d = RENDER.saringAktif(data({ seksi: [
    seksi({ blok: 'alasan', judul: 'Tidak ada biaya marketplace.', teks: 'Lebih terjangkau.' }),
    seksi({ blok: 'alasan', urutan: 2, judul: 'Sudah dicabut', aktif: false })
  ] }));
  const html = RENDER.kenapaBeranda(d);
  KONTEN.kenapa.forEach(function (k) { assert.ok(html.indexOf(RENDER.esc(k.judul)) !== -1, k.judul); });
  assert.match(html, /Tidak ada biaya marketplace\./);
  assert.match(html, /Lebih terjangkau\./);
  assert.doesNotMatch(html, /Sudah dicabut/);
  // Satu panggung untuk tiap butir; yang tampak lebih dulu hanya yang pertama.
  const n = KONTEN.kenapa.length + 1;
  assert.strictEqual(hitung(html, /class="kg-panel/g), n);
  assert.strictEqual(hitung(html, /class="kg-panel aktif/g), 1);
  assert.strictEqual(hitung(html, /aria-expanded="true"/g), 1);
});

test('produk yang disorot tampil lebih dulu di Semua Produk, tanpa membuang yang lain', function () {
  const d = data();
  d.produk[2].sorot = true;
  const html = RENDER.semuaProduk(d);
  const urut = (html.match(/href="\/produk\/([^/]+)\//g) || []).map(function (x) { return x.split('/')[2]; });
  assert.deepStrictEqual(urut, ['robusta', 'arabika', 'semiwash']);
  assert.match(html, /class="kartu"[^>]*data-kategori="specialty arabika"[^>]*data-harga="58000 180000"/);
});

test('angka di bagian cerita dihitung dari katalog, bukan ditulis tangan', function () {
  const html = RENDER.ceritaBeranda(data({ seksi: [seksi({ blok: 'cerita', judul: 'Cerita', teks: 'Isi.' })] }));
  assert.match(html, /<b>3<\/b>\s*<span>Jenis kopi/);
  assert.match(html, /<b>4<\/b>\s*<span>Pilihan ukuran/);
  assert.match(html, new RegExp('<b>' + RENDER.MARKETPLACES.length + '</b>\\s*<span>Toko marketplace'));
  assert.strictEqual(RENDER.ceritaBeranda(data()), '', 'belum ditulis berarti tidak digambar');
});

// --- Artikel ----------------------------------------------------------------

test('tiap artikel punya alamat unik, isi, dan lama baca yang dihitung', function () {
  const slug = KONTEN.artikel.map(function (a) { return a.slug; });
  assert.strictEqual(new Set(slug).size, slug.length);
  KONTEN.artikel.forEach(function (a) {
    assert.match(a.slug, /^[a-z0-9-]+$/);
    assert.ok(a.judul && a.ringkas && a.blok.length >= 3, a.slug + ' belum lengkap');
    assert.ok(RENDER.menitBaca(a) >= 1);
    const html = RENDER.artikelHalaman(data(), a);
    assert.strictEqual(hitung(html, /<h1[ >]/g), 1);
    assert.match(html, /mnt baca/);
  });
  assert.match(RENDER.artikelDaftar(data()), new RegExp('href="/artikel/' + slug[0] + '/"'));
});

test('artikel tidak menyebut hal yang belum ada: voucher, rating, gratis ongkir, P-IRT, BPOM', function () {
  const teks = JSON.stringify(KONTEN.artikel) + JSON.stringify(KONTEN.kenapa);
  assert.doesNotMatch(teks, /voucher|ulasan|rating|gratis ongkir|P-?IRT|BPOM|terlaris/i);
});

// --- Katalog ----------------------------------------------------------------

test('panel saringan menghitung harga per rentang dari semua ukuran', function () {
  const html = RENDER.shop(data(), null);
  assert.match(html, /data-min="0" data-maks="49999"[\s\S]*?\(2\)/);
  assert.match(html, /data-min="50000" data-maks="100000"[\s\S]*?\(1\)/);
  assert.match(html, /data-min="100001"[\s\S]*?\(1\)/);
  assert.match(html, /href="\/kategori\/arabika\/"[\s\S]*?\(2\)/);
});

test('halaman kategori menandai kategorinya dan memberi jalan menghapus saringannya', function () {
  const d = data();
  const html = RENDER.shop(d, d.kategori[1]);
  assert.match(html, /href="\/kategori\/arabika\/" aria-current="page"/);
  assert.match(html, /class="sar-aktif"[\s\S]*href="\/shop\/"/);
  assert.strictEqual(hitung(html, /<h1[ >]/g), 1);
  assert.match(html, /<h1>Arabika<\/h1>/);
});

// --- Produk -----------------------------------------------------------------

test('kartu Atur pembelian: subtotal awal sama dengan harga pilihan awal', function () {
  const d = data();
  const html = RENDER.produk(d, d.produk[0]);
  assert.match(html, /id="atur-pembelian"/);
  assert.match(html, /id="atur-subtotal">Rp58\.000</);
  assert.match(html, /id="atur-varian">200 g, Biji</);
  assert.match(html, /id="tambah-keranjang"/);
  assert.match(html, /id="beli-langsung"/);
});

test('subtotal awal ikut aturan biji utuh = harga Premium', function () {
  const d = data({ varian: [
    { id: 5, produk_id: 1, label_ukuran: '200 g Original', harga: 58000, harga_coret: null, stok: null },
    { id: 32, produk_id: 1, label_ukuran: '200 g Premium', harga: 81000, harga_coret: null, stok: null }
  ] });
  assert.match(RENDER.produk(d, d.produk[0]), /id="atur-subtotal">Rp81\.000</);
});

test('produk habis tidak menawarkan tombol beli apa pun', function () {
  const d = data();
  d.varian.forEach(function (v) { v.stok = 0; });
  const html = RENDER.produk(d, d.produk[0]);
  assert.doesNotMatch(html, /id="tambah-keranjang"|id="beli-langsung"/);
  assert.match(html, /Stok habis/);
});

// ---------------------------------------------------------------------------
// Satu spanduk selebar layar (diminta pemilik 30 Desember 2026)
// ---------------------------------------------------------------------------

// Spanduk kini selebar isi halaman. Kalau sizes masih menyebut separuhnya,
// peramban mengambil berkas 800 piksel dan menariknya jadi 1231 -- buram, tanpa
// galat apa pun.
test('foto spanduk diminta selebar halaman, bukan separuhnya', function () {
  const html = RENDER.spandukUtama(data({ seksi: [
    seksi({ blok: 'hero', judul: 'Toko', foto_path: 's/1', foto_lebar: [400, 800, 1600] }),
    seksi({ blok: 'spanduk', foto_path: 's/2', foto_lebar: [400, 800, 1600] })
  ] }));
  assert.strictEqual(hitung(html, /sizes="\(max-width: 760px\) 94vw, 1231px"/g), 2);
});

// Yang dipotong hanya bentuk yang memang dirancang untuk dipotong. Spanduk
// 1080 x 300 yang dipaksa memenuhi kotak kehilangan huruf di kiri dan kanannya,
// dan gambar persegi kehilangan hampir semuanya.
test('spanduk yang terlalu lebar atau terlalu tinggi ditampilkan utuh, yang 2 banding 1 dipotong', function () {
  assert.strictEqual(RENDER.spandukUtuh(1600, 800), false);
  assert.strictEqual(RENDER.spandukUtuh(1600, 615), false, 'pas dengan kotaknya');
  assert.strictEqual(RENDER.spandukUtuh(1080, 300), true);
  assert.strictEqual(RENDER.spandukUtuh(800, 800), true);
  assert.strictEqual(RENDER.spandukUtuh(0, 0), false, 'gambarnya belum terbaca');
});

// ---------------------------------------------------------------------------
// Diskon
// ---------------------------------------------------------------------------

// "Biji" adalah gilingan pertama, jadi itulah yang tertekan waktu halamannya
// dibuka, dan harganya harga Premium. Dulu harga coret Premium tidak ikut:
// diskonnya baru kelihatan setelah pembeli memilih gilingan lain.
test('harga coret Premium ikut tampil untuk Original yang dipesan biji', function () {
  const d = data({ varian: [
    { id: 5, produk_id: 1, label_ukuran: '200 g Original', harga: 52000, harga_coret: 58000, stok: null },
    { id: 32, produk_id: 1, label_ukuran: '200 g Premium', harga: 73000, harga_coret: 81000, stok: null }
  ] });
  const html = RENDER.produk(d, d.produk[0]);
  assert.match(html, /id="harga-tampil"><b>Rp73\.000<\/b><s>Rp81\.000<\/s>/);
  assert.match(html, /data-varian="5"[^>]*data-harga-biji="73000" data-coret-biji="81000"/);
});

test('kartu katalog mencoret harga lama ukuran termurahnya, dan diam kalau yang termurah tidak diskon', function () {
  const d = data();
  d.varian[0].harga_coret = 65000;
  const kartuArabika = function () { return RENDER.shop(d).match(/<a class="kartu" href="\/produk\/arabika\/"[\s\S]*?<\/a>/)[0]; };
  assert.match(kartuArabika(), /<b>Rp58\.000<\/b><\/p><p class="potongan"><span class="tanda sale">[^<]*<\/span><s>Rp65\.000<\/s>/);
  // Foto pemilik memuat nama kopinya di sudut kiri atas; tanda di sana menutupinya.
  assert.doesNotMatch(kartuArabika().split('class="isi"')[0], /Diskon/);
  d.varian[0].harga_coret = null;
  d.varian[1].harga_coret = 200000;
  const html = kartuArabika();
  assert.match(html, /Diskon/);
  assert.doesNotMatch(html, /<s>/, 'coret 1 kg di sebelah harga 200 g menyesatkan');
});

// ---------------------------------------------------------------------------
// Warna toko: cokelat logo, bukan oranye (diminta pemilik 30 Desember 2026)
// ---------------------------------------------------------------------------

const fs = require('node:fs');
const path = require('node:path');
const baca = function (nama) { return fs.readFileSync(path.join(__dirname, '..', nama), 'utf8'); };

function palet(tema) {
  const css = baca('public/etalase.css');
  const ambil = function (awal) {
    const blok = css.slice(css.indexOf(awal), css.indexOf('}', css.indexOf(awal)));
    return Object.fromEntries(Array.from(blok.matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})/g), function (m) { return [m[1], m[2]]; }));
  };
  const terang = ambil(':root, :root[data-tema="terang"] {');
  return tema === 'gelap' ? Object.assign({}, terang, ambil(':root[data-tema="gelap"] {')) : terang;
}

function kontras(a, b) {
  const terang = function (h) {
    const k = [1, 3, 5].map(function (i) {
      const v = parseInt(h.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2];
  };
  const x = [terang(a), terang(b)].sort(function (p, q) { return q - p; });
  return (x[0] + 0.05) / (x[1] + 0.05);
}

// Pemilik meminta rupanya tidak lagi sama dengan toko acuannya (31 Desember
// 2026): oranye, hijau tua, biru malam, dan hurufnya milik toko itu.
test('tidak ada sisa warna dan huruf toko acuan', function () {
  ['public/etalase.css', 'public/render.js', 'public/etalase.js', 'build.js'].forEach(function (f) {
    assert.doesNotMatch(baca(f), /E87D55|D86B42|FDF1EC|F9DDCF|F3C3AE|oranye/i, f);
    assert.doesNotMatch(baca(f), /004742|111921|E0F0EE|17, 25, 33|Plus.Jakarta/i, f);
  });
  assert.strictEqual(palet('terang').aksen, '#694013', 'cokelat tua dari berkas logo');
});

test('cokelatnya terbaca di mode terang dan gelap', function () {
  ['terang', 'gelap'].forEach(function (tema) {
    const w = palet(tema);
    assert.ok(kontras('#FFFFFF', w.aksen) >= 4.5, tema + ': tulisan putih di tombol');
    ['kertas', 'alas', 'kartu', 'aksen-muda'].forEach(function (alas) {
      assert.ok(kontras(w['aksen-teks'], w[alas]) >= 4.5, tema + ': harga di atas ' + alas);
      assert.ok(kontras(w.kabut, w[alas]) >= 4.5, tema + ': keterangan di atas ' + alas);
    });
    ['belah', 'malam'].forEach(function (bidang) {
      assert.ok(kontras('#FFFFFF', w[bidang]) >= 4.5, tema + ': tulisan putih di bidang ' + bidang);
    });
  });
});

test('tanda diskon menyebut persennya, dan "s/d" kalau tidak semua ukuran sama', function () {
  const d = data();
  const tanda = function () { return (RENDER.shop(d).match(/<span class="tanda sale">([^<]*)</) || [])[1]; };
  d.varian[0].harga = 55100; d.varian[0].harga_coret = 58000;
  d.varian[1].harga = 171000; d.varian[1].harga_coret = 180000;
  assert.strictEqual(tanda(), 'Diskon 5%');
  d.varian[1].harga = 162000;
  assert.strictEqual(tanda(), 'Diskon s/d 10%');
  d.varian[1].harga = 180000; d.varian[1].harga_coret = null;
  assert.strictEqual(tanda(), 'Diskon s/d 5%', '1 kg tidak ikut diskon');
  // Dibulatkan ke bawah: potongan 5,9% tidak boleh ditulis 6%.
  d.varian[0].harga = 54600;
  assert.strictEqual(tanda(), 'Diskon s/d 5%');
});

// --- Keuntungan dan kebijakan (31 Desember 2026) ---------------------------

test('foto bawaan Kenapa Gemeos bisa diganti pemilik, satu per satu', function () {
  const asal = RENDER.kenapaBeranda(data());
  const html = RENDER.kenapaBeranda(data({ seksi: [
    seksi({ id: 50, blok: 'kenapa', urutan: 1, judul: 'Kirim' }),
    seksi({ id: 52, blok: 'kenapa', urutan: 3, judul: 'Jaminan', foto_path: 'seksi/52/1', foto_lebar: [400, 1600] })
  ] }));
  const panel = function (h) { return h.split('class="kg-panel').slice(1); };
  assert.match(panel(html)[2], /seksi\/52\/1-1600\.webp/);
  assert.doesNotMatch(panel(html)[2].split('kg-lencana')[0], /kg-dekat|--posisi/, 'foto pemilik tampil apa adanya');
  assert.strictEqual(panel(html)[0], panel(asal)[0], 'yang belum diganti tidak berubah');
  assert.doesNotMatch(html, /undefined/);
});

const GRATIS = { gratisOngkirDari: 200000, keuntungan: KONTEN.keuntungan };

test('halaman Keuntungan memuat ketiga bagian yang ditautkan bilah atas', function () {
  const html = RENDER.keuntungan(data(GRATIS));
  ['jaminan', 'ongkir', 'asli'].forEach(function (id) {
    assert.match(html, new RegExp('<section[^>]*id="' + id + '"'), id);
    assert.match(html, new RegExp('href="#' + id + '"'), 'tautan ke ' + id);
  });
  assert.strictEqual((html.match(/<h1/g) || []).length, 1);
  assert.match(html, /Rp200\.000/);
  assert.doesNotMatch(html, /undefined|\*\*|\{/);
});

test('halaman Keuntungan tidak menjanjikan gratis ongkir kalau promonya mati', function () {
  const html = RENDER.keuntungan(data({ gratisOngkirDari: null, keuntungan: KONTEN.keuntungan }));
  assert.doesNotMatch(html, /gratis ongkir/i);
  assert.match(html, /<section[^>]*id="ongkir"/);
});

test('halaman kebijakan: daftar isi menunjuk semua judulnya, dan promonya ikut hidup matinya', function () {
  const hal = KONTEN.halaman.find(function (h) { return h.slug === 'pengiriman'; });
  const hidup = RENDER.kebijakan(data(GRATIS), hal, 'https://wa.me/62');
  const mati = RENDER.kebijakan(data({ gratisOngkirDari: null }), hal, 'https://wa.me/62');
  assert.match(hidup, /Rp200\.000/);
  assert.match(hidup, /id="gratis-ongkir"/);
  assert.doesNotMatch(mati, /gratis ongkir/i);
  [hidup, mati].forEach(function (html) {
    const judul = Array.from(html.matchAll(/<h2 id="([^"]+)"/g), function (m) { return m[1]; });
    const isi = Array.from(html.matchAll(/<a href="#([^"]+)"/g), function (m) { return m[1]; });
    assert.ok(judul.length > 4);
    assert.deepStrictEqual(isi, judul);
    assert.match(html, /wa\.me\/62/);
    assert.doesNotMatch(html, /undefined/);
  });
});

test('blok langkah, angka, tabel, dan banding digambar dan di-escape', function () {
  const html = RENDER.blokTulisan([
    { langkah: [['Satu <b>', 'Isi & isi']] }, { angka: [['3 hari', 'Batas "lapor"']] },
    { tabel: { kepala: ['Kurir', 'Tarif'], baris: [['JNE <i>', 'Rp9.000']] } },
    { banding: [{ judul: 'Bisa', isi: ['Bocor'], baik: true }, { judul: 'Tidak', isi: ['Dibuka'] }] }
  ]);
  assert.match(html, /<ol class="tl-langkah"><li><b>Satu &lt;b&gt;<\/b><span>Isi &amp; isi<\/span><\/li><\/ol>/);
  assert.match(html, /Batas &quot;lapor&quot;/);
  assert.match(html, /<th scope="row">JNE &lt;i&gt;<\/th><td>Rp9\.000<\/td>/);
  assert.match(html, /class="baik"/);
});

test('halaman produk menyebut ketentuan yang sama dengan halaman kebijakannya', function () {
  const d = data();
  const html = RENDER.produk(d, d.produk[0]);
  assert.doesNotMatch(html, /2 x 24|1–3 hari|1 sampai 3 hari/);
  assert.match(html, /1 sampai 2 hari kerja/);
  assert.match(html, /paling lambat 3 hari/);
});

test('foto kategori milik pemilik dipakai di kartu dan di deretan kategori', function () {
  const d = data();
  d.kategori = d.kategori.map(function (k) {
    return k.id === 2 ? Object.assign({}, k, { foto_path: 'kategori/2/9', foto_lebar: [400, 800] }) : k;
  });
  const kartu = RENDER.beranda(d).split('class="kb-kartu"').slice(1, 4);
  assert.match(kartu[1], /kategori\/2\/9-400\.webp/);
  assert.match(kartu[0], /\/1\/a-400\.webp/, 'kategori lain tetap memakai foto produknya');
  assert.match(RENDER.kategoriBeranda(d), /href="\/kategori\/arabika\/"><img src="[^"]*kategori\/2\/9-400\.webp/);
});

test('kategori berfoto sendiri tidak tergeser oleh kategori lain yang produknya sama', function () {
  const d = data();
  d.kategori = d.kategori.slice(0, 2).map(function (k) { return Object.assign({}, k, { foto_path: 'kategori/' + k.id + '/9', foto_lebar: [400] }); })
    .concat(d.kategori.slice(2));
  // Satu-satunya produk di kedua kategori pertama itu sama.
  d.produkKategori = [{ produk_id: 1, kategori_id: 1 }, { produk_id: 1, kategori_id: 2 }, { produk_id: 3, kategori_id: 3 }];
  assert.deepStrictEqual(RENDER.kartuKategori(d).map(function (x) { return x.kategori.slug; }),
    ['specialty', 'arabika', 'robusta-puntang']);
});

// Pemilik, 31 Desember 2026: ikon yang dibuat lonjong seperti biji terlihat
// "digepengkan". Yang bersudut 50% harus sama lebar dan tingginya.
test('ikon bulat benar-benar bulat', function () {
  const css = baca('public/etalase.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const aturan = css.match(/[^{}]+\{[^{}]*\}/g) || [];
  const bulat = aturan.filter(function (a) { return /border-radius: 50%/.test(a) || /\.bulat \{/.test(a); });
  assert.ok(bulat.length >= 10);
  bulat.forEach(function (a) {
    const lebar = a.match(/[^-]width: (\d+)px/), tinggi = a.match(/[^-]height: (\d+)px/);
    if (lebar && tinggi) assert.strictEqual(lebar[1], tinggi[1], a.trim().slice(0, 90));
  });
});

// Pemilik, 31 Desember 2026: tulisan di halaman Artikel menempel ke tepi.
// .artikel (bagian beranda, latar selebar layar) menimpa jarak samping .wrap.
test('halaman Artikel tidak menempel ke tepi', function () {
  const css = baca('public/etalase.css').replace(/\r/g, '');
  assert.match(RENDER.artikelDaftar(data()), /class="wrap artikel"/);
  const luar = css.match(/^\.wrap\.artikel \{([^}]*)\}/m);
  assert.ok(luar, 'butuh aturan di luar media query');
  assert.match(luar[1], /background: none/);
  assert.match(luar[1], /padding: \S+ 24px/);
});

// Pemilik, 31 Desember 2026: kotak "Mau seduh apa hari ini?" yang krem tidak
// nyambung dengan bagian krem di bawahnya. Kotaknya putih, dan ada jaraknya.
test('kotak kategori putih seperti halamannya', function () {
  const css = baca('public/etalase.css').replace(/\r/g, '');
  ['ktg-kotak', 'ktg-atas'].forEach(function (nama) {
    (css.match(new RegExp('\\.' + nama + ' \\{[^}]*\\}', 'g')) || []).forEach(function (a) { assert.doesNotMatch(a, /--krem/, a); });
  });
  assert.match(css.match(/^\.ktg-kotak \{[^}]*\}/m)[0], /background: var\(--kartu\)/);
  assert.match(css.match(/^\.ktg \{[^}]*\}/m)[0], /padding: \S+ 0 [1-9]\d*px/);
});
