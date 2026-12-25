/**
 * Perakit halaman.
 *
 * Yang diuji di sini adalah hal-hal yang salahnya tidak berbunyi: harga yang
 * tidak ikut ke HTML tetap menghasilkan halaman yang terlihat baik-baik saja,
 * dan baru ketahuan waktu tidak ada yang menemukannya di Google. Karena itu
 * beberapa tes memeriksa isi teksnya, bukan hanya bahwa fungsinya tidak
 * melempar galat.
 */

const test = require('node:test');
const assert = require('node:assert');
const RENDER = require('../public/render.js');

const BASIS = 'https://contoh/foto';

function seksi(ubah) {
  return Object.assign({
    id: 1, halaman: 'home', blok: 'hero', urutan: 0,
    judul: null, subjudul: null, teks: null,
    tombol_label: null, tombol_url: null, tombol2_label: null, tombol2_url: null,
    foto_path: null, foto_lebar: null, video_path: null, aktif: true
  }, ubah || {});
}

function data(ubah) {
  const dasar = {
    basisFoto: BASIS,
    seksi: [],
    produk: [{
      id: 1, slug: 'arabika-puntang', nama: 'Kopi Arabika Puntang',
      origin: 'Gunung Puntang, Jawa Barat', proses: null, roast: null, altitude: null,
      varietas: null, catatan_rasa: null, ringkas: null, deskripsi: null,
      opsi_giling: ['Biji', 'Gilingan Halus']
    }],
    varian: [
      { id: 10, produk_id: 1, sku: '10200', label_ukuran: '200 g', harga: 63100, harga_coret: null, stok: null },
      { id: 11, produk_id: 1, sku: '10500', label_ukuran: '500 g', harga: 111900, harga_coret: null, stok: null }
    ],
    foto: [],
    kategori: [
      { id: 1, nama: 'Arabika', slug: 'arabika', urutan: 10, aktif: true },
      { id: 2, nama: 'Commodity Blend', slug: 'commodity-blend', urutan: 20, aktif: true }
    ],
    produkKategori: [{ produk_id: 1, kategori_id: 1 }]
  };
  return Object.assign(dasar, ubah || {});
}

test('rupiah dipisah titik dan tanpa desimal', function () {
  assert.strictEqual(RENDER.rp(63100), 'Rp63.100');
  assert.strictEqual(RENDER.rp(1000000), 'Rp1.000.000');
  assert.strictEqual(RENDER.rp(0), 'Rp0');
  assert.strictEqual(RENDER.rp('111900.00'), 'Rp111.900');
});

// Halaman produk adalah satu-satunya hal yang dibaca Google dan pengintip
// tautan WhatsApp. Kalau nama dan harganya tidak ada di HTML, seluruh alasan
// membangun halaman statis ikut hilang.
test('halaman produk memuat nama dan harga di HTML', function () {
  const d = data();
  const html = RENDER.produk(d, d.produk[0]);
  assert.match(html, /Kopi Arabika Puntang/);
  assert.match(html, /Rp63\.100/);
  assert.match(html, /200 g/);
  assert.match(html, /500 g/);
});

test('halaman produk memuat pilihan gilingan sebagai tombol', function () {
  const d = data();
  const html = RENDER.produk(d, d.produk[0]);
  assert.match(html, /Gilingan Halus/);
  assert.match(html, /Pilihan gilingan/);
});

test('harga yang ditampilkan lebih dulu adalah varian pertama yang tidak habis', function () {
  const d = data();
  d.varian[0].stok = 0;               // 200 g habis
  const html = RENDER.produk(d, d.produk[0]);
  // Harga besar mengambil 500 g, dan tombol 200 g dimatikan.
  assert.match(html, /harga-tampil"><b>Rp111\.900/);
  assert.match(html, /data-varian="10"[^>]*disabled/);
});

test('produk yang semua variannya habis kehilangan tombol beli', function () {
  const d = data();
  d.varian.forEach(function (v) { v.stok = 0; });
  const html = RENDER.produk(d, d.produk[0]);
  assert.match(html, /Stok habis/);
  assert.doesNotMatch(html, /Beli di TikTok Shop/);
});

test('stok null berarti tersedia, bukan habis', function () {
  const d = data();
  assert.strictEqual(RENDER.produkHabis(d, d.produk[0]), false);
});

// Kategori jadi alamat tersendiri supaya bisa dibagikan dan diindeks; kalau
// kembali jadi tombol saring, alamat itu hilang tanpa ada yang error.
test('saringan kategori berupa tautan ke alamatnya sendiri', function () {
  const d = data();
  const html = RENDER.shop(d, null);
  assert.match(html, /href="\/kategori\/arabika\/"/);
  assert.match(html, /href="\/produk\/arabika-puntang\/"/);
});

// Slug diambil dari barisnya, bukan dihitung dari namanya. Kalau suatu saat
// dihitung lagi, mengganti nama kategori diam-diam memindahkan alamatnya dan
// membuang peringkat yang sudah menempel di sana.
test('alamat kategori memakai slug tersimpan, bukan namanya', function () {
  const d = data({
    kategori: [{ id: 1, nama: 'Nama Baru Yang Panjang', slug: 'arabika', urutan: 10, aktif: true }],
    produkKategori: [{ produk_id: 1, kategori_id: 1 }]
  });
  const html = RENDER.shop(d, null);
  assert.match(html, /href="\/kategori\/arabika\/"/);
  assert.match(html, /Nama Baru Yang Panjang/);
  assert.doesNotMatch(html, /nama-baru-yang-panjang/);
});

// Chip yang mengantar ke halaman kosong terasa seperti toko kehabisan barang.
test('kategori tanpa produk tidak digambar sebagai chip', function () {
  const html = RENDER.shop(data(), null);
  assert.doesNotMatch(html, /Commodity Blend/);
});

test('satu produk boleh berada di lebih dari satu kategori', function () {
  const d = data({
    produkKategori: [{ produk_id: 1, kategori_id: 1 }, { produk_id: 1, kategori_id: 2 }]
  });
  assert.deepStrictEqual(
    Array.from(RENDER.kategoriProduk(d, 1)).map(function (k) { return k.nama; }),
    ['Arabika', 'Commodity Blend']);
  assert.strictEqual(RENDER.produkKategori(d, 2).length, 1);
  const html = RENDER.shop(d, null);
  assert.match(html, /href="\/kategori\/commodity-blend\/"/);
});

test('halaman kategori hanya memuat produk kategori itu', function () {
  const d = data({
    produk: [
      { id: 1, slug: 'satu', nama: 'Kopi Satu', origin: null, proses: null, roast: null,
        altitude: null, varietas: null, catatan_rasa: null, ringkas: null, deskripsi: null,
        opsi_giling: [] },
      { id: 2, slug: 'dua', nama: 'Kopi Dua', origin: null, proses: null, roast: null,
        altitude: null, varietas: null, catatan_rasa: null, ringkas: null, deskripsi: null,
        opsi_giling: [] }
    ],
    varian: [
      { id: 10, produk_id: 1, sku: 'a', label_ukuran: '200 g', harga: 1000, harga_coret: null, stok: null },
      { id: 11, produk_id: 2, sku: 'b', label_ukuran: '200 g', harga: 2000, harga_coret: null, stok: null }
    ],
    produkKategori: [{ produk_id: 1, kategori_id: 1 }, { produk_id: 2, kategori_id: 2 }]
  });
  const html = RENDER.shop(d, d.kategori[0]);
  assert.match(html, /Kopi Satu/);
  assert.doesNotMatch(html, /Kopi Dua/);
  assert.match(html, /1 produk/);
});

// Produk yang belum dimasukkan ke kategori mana pun tetap harus punya halaman
// yang utuh -- remahnya saja yang lebih pendek.
test('produk tanpa kategori tetap menghasilkan halaman yang benar', function () {
  const d = data({ produkKategori: [] });
  const html = RENDER.produk(d, d.produk[0]);
  assert.match(html, /Kopi Arabika Puntang/);
  assert.doesNotMatch(html, /href="\/kategori\//);
});

test('katalog tanpa produk mengarahkan ke marketplace, bukan halaman kosong', function () {
  const html = RENDER.shop(data({ produk: [], varian: [] }), null);
  assert.match(html, /Etalasenya sedang disiapkan/);
  assert.match(html, /tk\.tokopedia\.com/);
});

// Ukuran hanya disebut di halaman produk, tempat orang benar-benar memilihnya.
// Di kartu, delapan potong berat membuat tinggi kartu berbeda-beda dan menutupi
// yang justru membedakan produknya: asalnya.
test('kartu beranda dan shop tidak menampilkan daftar ukuran', function () {
  const d = data();
  const depan = RENDER.beranda(d);
  const shop = RENDER.shop(d, null);
  assert.doesNotMatch(depan, /class="ukuran"/);
  assert.doesNotMatch(shop, /class="ukuran"/);
  assert.match(depan, /Gunung Puntang, Jawa Barat/);
  assert.match(shop, /Gunung Puntang, Jawa Barat/);
  assert.match(RENDER.produk(d, d.produk[0]), /200 g/);
});

// -- Halaman depan dan Tentang Kami ----------------------------------------
//
// Bagian yang belum diisi pemilik tidak boleh digambar. Judul tanpa isi
// terlihat seperti halaman yang rusak; halaman yang lebih pendek hanya terlihat
// ringkas, dan itu keadaan yang jujur selama isinya memang belum ditulis.

test('bagian halaman depan yang kosong tidak digambar sama sekali', function () {
  const html = RENDER.beranda(data({
    seksi: [
      seksi({ id: 1, blok: 'cerita' }),
      seksi({ id: 2, blok: 'testimoni', urutan: 1 }),
      seksi({ id: 3, blok: 'lokasi', urutan: 1 })
    ]
  }));
  assert.doesNotMatch(html, /class="cerita"/);
  assert.doesNotMatch(html, /class="testimoni"/);
  assert.doesNotMatch(html, /class="lokasi"/);
});

test('bagian yang sudah diisi muncul beserta tombolnya', function () {
  const html = RENDER.beranda(data({
    seksi: [
      seksi({ id: 1, blok: 'cerita', judul: 'Mulai dari satu drum',
              teks: 'Paragraf satu.\n\nParagraf dua.',
              tombol_label: 'Selengkapnya', tombol_url: '/tentang/' })
    ]
  }));
  assert.match(html, /class="cerita"/);
  assert.match(html, /Mulai dari satu drum/);
  assert.match(html, /<p>Paragraf satu\.<\/p><p>Paragraf dua\.<\/p>/);
  assert.match(html, /href="\/tentang\/"[^>]*>Selengkapnya/);
});

// Tautan keluar harus membuka tab baru; tautan ke halaman sendiri tidak boleh.
// Yang kedua membuat pembeli menumpuk tab tanpa pernah memintanya.
test('hanya tautan keluar yang membuka tab baru', function () {
  const html = RENDER.beranda(data({
    seksi: [
      seksi({ id: 1, blok: 'lokasi', urutan: 1, judul: 'Roastery', teks: 'Jalan Contoh 1',
              tombol_label: 'Google Maps', tombol_url: 'https://maps.example/x',
              tombol2_label: 'WhatsApp', tombol2_url: 'https://wa.me/620000' })
    ]
  }));
  assert.match(html, /href="https:\/\/maps\.example\/x" target="_blank" rel="noopener"/);
  assert.match(html, /href="https:\/\/wa\.me\/620000" target="_blank" rel="noopener"/);
});

// Latar hero berupa video, dan tiap atributnya perlu. Tanpa `muted` dan
// `playsinline`, browser HP menolak memutarnya sendiri -- yang tampil bukan
// video melainkan kotak hitam dengan tombol putar di tengahnya, tepat di bagian
// halaman yang pertama dilihat orang.
test('video hero membawa atribut yang membuatnya boleh berjalan sendiri', function () {
  const html = RENDER.beranda(data({
    seksi: [seksi({ judul: 'Judulnya', video_path: 'seksi/1/video-9.mp4',
                    foto_path: 'seksi/1/p', foto_lebar: [400, 1600] })]
  }));
  assert.match(html, /<video class="hero-media" autoplay muted loop playsinline preload="metadata"/);
  assert.match(html, /<source src="[^"]*seksi\/1\/video-9\.mp4" type="video\/mp4">/);
  assert.match(html, /class="hero hero-bervideo"/);
});

// Gambar diamnya elemen sendiri, bukan cuma atribut `poster`: atribut itu hilang
// begitu videonya jalan, sementara elemen ini yang tetap tampil untuk orang yang
// perangkatnya minta gerakan dikurangi -- CSS bisa menyembunyikan video, tapi
// tidak bisa menghentikannya.
test('gambar pengganti digambar sebagai elemen sendiri, bukan cuma atribut poster', function () {
  const html = RENDER.beranda(data({
    seksi: [seksi({ video_path: 'seksi/1/v.mp4', foto_path: 'seksi/1/p', foto_lebar: [400, 1600] })]
  }));
  assert.match(html, /<img class="hero-media hero-diam" src="[^"]*seksi\/1\/p-1600\.webp"/);
  assert.match(html, /poster="[^"]*seksi\/1\/p-1600\.webp"/);
});

test('tanpa video, gambar pengganti saja sudah cukup jadi latar', function () {
  const html = RENDER.beranda(data({
    seksi: [seksi({ foto_path: 'seksi/1/p', foto_lebar: [400, 800] })]
  }));
  assert.match(html, /<img class="hero-media hero-diam"/);
  assert.doesNotMatch(html, /<video/);
});

// Tanpa keduanya hero kembali polos. Yang tidak boleh terjadi adalah elemen
// media kosong: `<video>` tanpa sumber menggambar kotak hitam.
test('hero tanpa video dan tanpa gambar tidak menyisakan elemen media kosong', function () {
  const hero = RENDER.beranda(data()).split('class="wrap"')[0];
  assert.doesNotMatch(hero, /<video/);
  assert.doesNotMatch(hero, /<img/);
  assert.doesNotMatch(hero, /hero-latar/);
  assert.doesNotMatch(hero, /hero-bervideo/);
});

test('tipe video mengikuti ekstensi berkasnya', function () {
  assert.strictEqual(RENDER.tipeVideo('a/b/hero.mp4'), 'video/mp4');
  assert.strictEqual(RENDER.tipeVideo('a/b/hero.webm'), 'video/webm');
  assert.strictEqual(RENDER.tipeVideo('a/b/hero.MP4'), 'video/mp4');
  assert.strictEqual(RENDER.tipeVideo(''), 'video/mp4');
});

test('hero memakai tulisan pemilik kalau ada, dan tetap berdiri kalau belum', function () {
  const sendiri = RENDER.beranda(data({
    seksi: [seksi({ judul: 'Judul dari pemilik', subjudul: 'Label kecil' })]
  }));
  assert.match(sendiri, /Judul dari pemilik/);
  assert.match(sendiri, /Label kecil/);

  const bawaan = RENDER.beranda(data());
  assert.match(bawaan, /class="hero"/);
  assert.match(bawaan, /href="\/shop\/"/);
});

test('kartu alasan tanpa foto tampil sebagai pita, bukan kartu setengah kosong', function () {
  const polos = RENDER.beranda(data({
    seksi: [
      seksi({ id: 1, blok: 'alasan', urutan: 1, judul: 'Murni 100%', teks: 'Tanpa campuran.' }),
      seksi({ id: 2, blok: 'alasan', urutan: 2, judul: 'Pilih gilingan', teks: 'Biji sampai halus.' })
    ]
  }));
  assert.match(polos, /class="pita"/);
  assert.doesNotMatch(polos, /class="alasan"/);

  const berfoto = RENDER.beranda(data({
    seksi: [
      seksi({ id: 1, blok: 'alasan', urutan: 1, judul: 'Murni 100%', teks: 'Tanpa campuran.',
              foto_path: 'seksi/1/abc', foto_lebar: [400, 800] }),
      seksi({ id: 2, blok: 'alasan', urutan: 2, judul: 'Pilih gilingan', teks: 'Biji sampai halus.' })
    ]
  }));
  assert.match(berfoto, /class="alasan"/);
  assert.match(berfoto, /seksi\/1\/abc-400\.webp/);
});

test('halaman tentang yang belum ditulis mengatakannya, bukan tampil kosong', function () {
  const html = RENDER.tentang(data());
  assert.match(html, /Halamannya sedang ditulis/);
  assert.match(html, /href="\/shop\/"/);
});

test('halaman tentang menggambar kepala dan bagian-bagiannya', function () {
  const html = RENDER.tentang(data({
    seksi: [
      seksi({ id: 1, halaman: 'tentang', blok: 'hero', judul: 'Gemeos Coffee', teks: 'Pembuka.' }),
      seksi({ id: 2, halaman: 'tentang', blok: 'isi', urutan: 1, judul: 'Cara kami menyangrai',
              teks: 'Isi bagian.' })
    ]
  }));
  assert.match(html, /<h1>Gemeos Coffee<\/h1>/);
  assert.match(html, /Cara kami menyangrai/);
  assert.doesNotMatch(html, /Halamannya sedang ditulis/);
});

// Teks pemilik masuk ke atribut `alt` dan ke isi halaman; tanda kutip di
// dalamnya akan menutup atributnya lebih awal kalau tidak dilewatkan `esc`.
test('teks seksi yang memuat tanda kutip dan tag tidak bocor jadi HTML', function () {
  const html = RENDER.beranda(data({
    seksi: [seksi({ judul: 'Kopi "asli" <script>', teks: 'Aman & baik' })]
  }));
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /Kopi &quot;asli&quot; &lt;script&gt;/);
  assert.match(html, /Aman &amp; baik/);
});

// -- Foto ------------------------------------------------------------------

test('foto lama tanpa daftar lebar tetap memakai path apa adanya', function () {
  const f = { path: '3/lama.png' };
  assert.strictEqual(RENDER.urlFoto(BASIS, f), BASIS + '/3/lama.png');
  assert.strictEqual(RENDER.srcsetFoto(BASIS, f), '');
});

test('foto berukuran ganda memilih yang paling kecil tapi cukup', function () {
  const f = { path: '3/baru', lebar_tersedia: [400, 800, 1600] };
  assert.strictEqual(RENDER.urlFoto(BASIS, f, 400), BASIS + '/3/baru-400.webp');
  assert.strictEqual(RENDER.urlFoto(BASIS, f, 500), BASIS + '/3/baru-800.webp');
  // Diminta lebih besar dari yang ada: ambil yang terbesar, jangan mengarang
  // berkas yang tidak pernah diunggah.
  assert.strictEqual(RENDER.urlFoto(BASIS, f, 4000), BASIS + '/3/baru-1600.webp');
});

test('srcset hanya dibuat kalau ukurannya memang lebih dari satu', function () {
  assert.strictEqual(RENDER.srcsetFoto(BASIS, { path: '3/x', lebar_tersedia: [400] }), '');
  const set = RENDER.srcsetFoto(BASIS, { path: '3/x', lebar_tersedia: [400, 800] });
  assert.match(set, /3\/x-400\.webp 400w/);
  assert.match(set, /3\/x-800\.webp 800w/);
});

// -- Ringkasan untuk meta description --------------------------------------

test('ringkasan memakai tulisan pemilik kalau ada', function () {
  const d = data();
  d.produk[0].ringkas = 'Manis, asam bersih, cocok untuk V60.';
  assert.strictEqual(RENDER.ringkasan(d, d.produk[0]), 'Manis, asam bersih, cocok untuk V60.');
});

// Kalau belum ditulis, yang disusun hanya dari fakta yang memang ada di
// database -- origin, ukuran, harga. Tidak ada kalimat pemasaran yang dikarang
// atas nama toko.
test('ringkasan yang disusun sendiri hanya memakai fakta yang ada', function () {
  const d = data();
  const r = RENDER.ringkasan(d, d.produk[0]);
  assert.match(r, /Kopi Arabika Puntang/);
  assert.match(r, /Gunung Puntang/);
  assert.match(r, /200 g, 500 g/);
  assert.match(r, /Rp63\.100/);
});

test('slug kategori aman dipakai di alamat', function () {
  assert.strictEqual(RENDER.slugKategori('House Blend'), 'house-blend');
  assert.strictEqual(RENDER.slugKategori('Arabika FULL 100%'), 'arabika-full-100');
});

test('teks pemilik yang memuat tanda kutip tidak merusak atribut HTML', function () {
  const d = data();
  d.produk[0].nama = 'Kopi "Spesial" <Puntang>';
  const html = RENDER.produk(d, d.produk[0]);
  assert.doesNotMatch(html, /alt="Kopi "Spesial"/);
  assert.match(html, /&quot;Spesial&quot;/);
});

// Pencarian mencocokkan atribut ini, bukan teks yang terlihat di kartu. Ukuran
// tidak pernah tertulis di kartu sejak daftar beratnya dibuang, padahal "1 kg"
// termasuk yang paling sering diketik orang -- kalau ukurannya tidak ikut ke
// sini, kartunya tidak akan pernah ketemu.
test('kata pencarian memuat nama, asal, kategori, dan ukuran', function () {
  const d = data();
  const kata = RENDER.kataCari(d, d.produk[0]);
  assert.match(kata, /kopi arabika puntang/);
  assert.match(kata, /gunung puntang/);
  assert.match(kata, /arabika/);
  assert.match(kata, /500 g/);
  assert.strictEqual(kata, kata.toLowerCase());
});

test('produk tanpa keterangan tetap bisa dicari lewat namanya', function () {
  const d = data({
    produk: [{ id: 1, slug: 'polos', nama: 'Kopi Polos', origin: null, proses: null, roast: null,
               altitude: null, varietas: null, catatan_rasa: null, ringkas: null, deskripsi: null,
               opsi_giling: [] }],
    varian: [], produkKategori: []
  });
  assert.strictEqual(RENDER.kataCari(d, d.produk[0]), 'kopi polos');
});

// Barisan produk di halaman depan. Yang penting bukan penyorotannya, tapi
// perilaku waktu belum ada yang disorot: bagian yang mendadak kosong setelah
// migrasi berjalan terlihat seperti kerusakan, padahal cuma belum diisi.
test('halaman depan menampilkan delapan produk pertama selama belum ada yang disorot', function () {
  const banyak = [];
  for (let i = 1; i <= 12; i++) {
    banyak.push({ id: i, slug: 'k' + i, nama: 'Kopi ' + i, origin: null, proses: null, roast: null,
                  altitude: null, varietas: null, catatan_rasa: null, ringkas: null, deskripsi: null,
                  opsi_giling: [], sorot: false });
  }
  const d = data({ produk: banyak, varian: [], produkKategori: [] });
  assert.strictEqual(RENDER.produkSorot(d).length, 8);
  assert.strictEqual(RENDER.produkSorot(d)[0].nama, 'Kopi 1');
});

test('kalau ada yang disorot, hanya yang disorot yang tampil', function () {
  const d = data({
    produk: [
      { id: 1, slug: 'a', nama: 'Kopi A', origin: null, proses: null, roast: null, altitude: null,
        varietas: null, catatan_rasa: null, ringkas: null, deskripsi: null, opsi_giling: [], sorot: false },
      { id: 2, slug: 'b', nama: 'Kopi B', origin: null, proses: null, roast: null, altitude: null,
        varietas: null, catatan_rasa: null, ringkas: null, deskripsi: null, opsi_giling: [], sorot: true }
    ],
    varian: [], produkKategori: []
  });
  assert.deepStrictEqual(Array.from(RENDER.produkSorot(d)).map(function (p) { return p.nama; }), ['Kopi B']);
  const html = RENDER.beranda(d);
  assert.match(html, /Kopi B/);
  assert.doesNotMatch(html, /Kopi A/);
});

test('barisan halaman depan digambar sebagai rel geser, bukan grid', function () {
  const html = RENDER.beranda(data());
  assert.match(html, /class="geser-rel"/);
  assert.match(html, /id="sorot-rel"/);
  // Panahnya harus terkirim dalam keadaan hidden: kalau tidak, halaman tanpa
  // JavaScript memasang dua tombol yang tidak menggeser apa pun.
  assert.match(html, /class="geser-panah kiri" type="button" aria-label="[^"]*" hidden/);
});

// -- Keranjang ---------------------------------------------------------------
//
// Keranjang menyimpan id dan jumlah saja; nama dan harganya dibaca ulang dari
// katalog tiap kali dibuka. Yang diuji di sini akibat dari pilihan itu: harga
// yang berubah harus ikut berubah di keranjang, dan varian yang hilang tidak
// boleh lenyap diam-diam.

function katalog(ubah) {
  return Object.assign({
    produk: [
      { id: 1, nama: 'Kopi Satu', slug: 'satu', foto: 'https://contoh/1.webp' },
      { id: 2, nama: 'Kopi Dua', slug: 'dua', foto: null }
    ],
    varian: [
      { id: 10, produk_id: 1, label_ukuran: '200 g', harga: 63100, stok: null },
      { id: 11, produk_id: 1, label_ukuran: '1 kg', harga: 250000, stok: 2 },
      { id: 20, produk_id: 2, label_ukuran: '250 g', harga: 45800, stok: 0 }
    ]
  }, ubah || {});
}

test('keranjang menjumlahkan harga dari katalog, bukan dari yang tersimpan', function () {
  const r = RENDER.ringkasKeranjang(katalog(), [{ v: 10, q: 2 }, { v: 20, q: 1 }]);
  assert.strictEqual(r.total, 63100 * 2 + 45800);
  assert.strictEqual(r.jumlah, 3);
  assert.strictEqual(r.baris[0].nama, 'Kopi Satu');
  assert.strictEqual(r.baris[0].subtotal, 126200);
});

test('varian yang sudah tidak ada di katalog dilaporkan, bukan dibuang diam-diam', function () {
  const r = RENDER.ringkasKeranjang(katalog(), [{ v: 10, q: 1 }, { v: 999, q: 1 }]);
  assert.strictEqual(r.baris.length, 1);
  assert.strictEqual(r.hilang.length, 1);
  assert.strictEqual(r.total, 63100);
});

test('jumlah melebihi stok ditandai, stok kosong berarti tidak dibatasi', function () {
  const r = RENDER.ringkasKeranjang(katalog(), [{ v: 11, q: 5 }, { v: 10, q: 99 }]);
  assert.strictEqual(r.baris[0].lebihStok, true);
  assert.strictEqual(r.baris[0].stok, 2);
  assert.strictEqual(r.baris[1].lebihStok, false);
  assert.strictEqual(r.baris[1].stok, null);
});

test('jumlah yang tidak masuk akal dibulatkan ke satu, bukan dipakai apa adanya', function () {
  const r = RENDER.ringkasKeranjang(katalog(), [{ v: 10, q: 0 }, { v: 20, q: -3 }]);
  assert.strictEqual(r.baris[0].qty, 1);
  assert.strictEqual(r.baris[1].qty, 1);
  assert.strictEqual(r.total, 63100 + 45800);
});

// Selama pembayaran di website belum ada, pesan inilah yang menutup penjualan.
// Kalau ukuran atau gilingannya tidak ikut, pemilik harus bertanya balik.
test('pesan WhatsApp memuat ukuran, gilingan, jumlah, dan total', function () {
  const r = RENDER.ringkasKeranjang(katalog(), [{ v: 10, q: 2, g: 'Gilingan Halus' }]);
  const pesan = RENDER.pesanWhatsapp(r);
  assert.match(pesan, /Kopi Satu 200 g \(Gilingan Halus\) x2 = Rp126\.200/);
  assert.match(pesan, /Total: Rp126\.200/);
  assert.match(pesan, /belum termasuk ongkir/);
});

test('produk tanpa pilihan gilingan tidak menulis tanda kurung kosong', function () {
  const r = RENDER.ringkasKeranjang(katalog(), [{ v: 20, q: 1 }]);
  assert.doesNotMatch(RENDER.pesanWhatsapp(r), /\(\)/);
});

test('halaman keranjang dibangun kosong dan membawa alamat WhatsApp', function () {
  const html = RENDER.keranjang('https://wa.me/628815865698');
  assert.match(html, /id="keranjang-isi"/);
  assert.match(html, /data-wa="https:\/\/wa\.me\/628815865698"/);
  assert.match(html, /<noscript>/);
});

// -- Spanduk halaman depan ---------------------------------------------------

test('spanduk tanpa foto tidak digambar sama sekali', function () {
  const html = RENDER.beranda(data({
    seksi: [seksi({ id: 9, blok: 'spanduk', judul: 'Juara 1 Tokopedia' })]
  }));
  assert.doesNotMatch(html, /class="spanduk"/);
});

test('spanduk berfoto digambar dengan keterangannya sebagai alt', function () {
  const html = RENDER.beranda(data({
    seksi: [seksi({ id: 9, blok: 'spanduk', judul: 'Juara 1 Tokopedia Paling Nyam 2024',
                    foto_path: 'seksi/9/spanduk.webp', foto_lebar: [400, 800, 1600] })]
  }));
  assert.match(html, /class="spanduk"/);
  assert.match(html, /alt="Juara 1 Tokopedia Paling Nyam 2024"/);
  assert.match(html, /seksi\/9\/spanduk/);
});

// Tulisan di dalam gambar tidak terbaca mesin mana pun. Kalau alt ikut kosong,
// klaim yang paling ingin dibaca orang justru satu-satunya yang tidak ada.
test('spanduk tanpa keterangan tetap tampil, altnya kosong bukan sampah', function () {
  const html = RENDER.beranda(data({
    seksi: [seksi({ id: 9, blok: 'spanduk', judul: null,
                    foto_path: 'seksi/9/spanduk.webp', foto_lebar: [800] })]
  }));
  assert.match(html, /class="spanduk"/);
  assert.match(html, /alt=""/);
});

test('spanduk bertautan dibungkus tautan, yang tidak tetap gambar biasa', function () {
  const berTautan = RENDER.beranda(data({
    seksi: [seksi({ id: 9, blok: 'spanduk', judul: 'Promo', tombol_url: '/shop/',
                    foto_path: 'seksi/9/a.webp', foto_lebar: [800] })]
  }));
  assert.match(berTautan, /<a class="spanduk-bingkai" href="\/shop\/">/);

  const polos = RENDER.beranda(data({
    seksi: [seksi({ id: 9, blok: 'spanduk', judul: 'Promo',
                    foto_path: 'seksi/9/a.webp', foto_lebar: [800] })]
  }));
  assert.match(polos, /<div class="spanduk-bingkai">/);
});

test('spanduk muncul di antara hero dan produk, bukan di bawah katalog', function () {
  const html = RENDER.beranda(data({
    seksi: [
      seksi({ id: 1, blok: 'hero', judul: 'GEMEOS' }),
      seksi({ id: 9, blok: 'spanduk', judul: 'Promo', foto_path: 'seksi/9/a.webp', foto_lebar: [800] })
    ]
  }));
  assert.ok(html.indexOf('class="spanduk"') < html.indexOf('id="sorot-rel"'));
});

test('spanduk melebar sampai tepi hanya kalau diminta', function () {
  const contained = RENDER.beranda(data({
    seksi: [seksi({ id: 9, blok: 'spanduk', judul: 'Promo', foto_path: 'a.webp', foto_lebar: [800] })]
  }));
  assert.doesNotMatch(contained, /class="spanduk penuh"/);
  assert.match(contained, /class="wrap"><section class="spanduk"/);

  const penuh = RENDER.beranda(data({
    seksi: [seksi({ id: 9, blok: 'spanduk', judul: 'Promo', subjudul: 'penuh',
                    foto_path: 'a.webp', foto_lebar: [800] })]
  }));
  assert.match(penuh, /<section class="spanduk penuh">/);
});

// -- Bagian Eksklusif dan spanduk bergulir -----------------------------------

test('judul Eksklusif tanpa daftar alasan tidak digambar', function () {
  const html = RENDER.beranda(data({
    seksi: [seksi({ id: 9, blok: 'eksklusif', judul: 'Eksklusif di toko kami' })]
  }));
  assert.doesNotMatch(html, /class="eksklusif"/);
});

// Judul kosong tidak boleh menghilangkan alasan yang sudah terisi -- itu isi
// yang sudah tayang sebelum bagian ini ada.
test('tanpa judul Eksklusif, daftar alasan tetap tampil dengan bentuk lamanya', function () {
  const html = RENDER.beranda(data({
    seksi: [seksi({ id: 2, blok: 'alasan', urutan: 1, judul: 'Murni 100%', teks: 'Tanpa campuran.' })]
  }));
  assert.doesNotMatch(html, /class="eksklusif"/);
  assert.match(html, /class="pita"/);
  assert.match(html, /Murni 100%/);
});

test('judul dan alasan bersama digambar sebagai dua kolom', function () {
  const html = RENDER.beranda(data({
    seksi: [
      seksi({ id: 9, blok: 'eksklusif', subjudul: 'Hanya di sini', judul: 'Eksklusif di toko kami' }),
      seksi({ id: 2, blok: 'alasan', urutan: 1, judul: 'Murni 100%', teks: 'Tanpa campuran.' })
    ]
  }));
  assert.match(html, /class="eksklusif"/);
  assert.match(html, /Eksklusif di toko kami/);
  assert.match(html, /Murni 100%/);
  assert.doesNotMatch(html, /class="pita"/);
});

test('spanduk bergulir hanya digambar kalau ada yang berfoto', function () {
  const kosong = RENDER.beranda(data({
    seksi: [seksi({ id: 9, blok: 'spanduk-geser', judul: 'Promo' })]
  }));
  assert.doesNotMatch(kosong, /class="spanduk-geser"/);

  const isi = RENDER.beranda(data({
    seksi: [seksi({ id: 9, blok: 'spanduk-geser', judul: 'Promo', foto_path: 'a.webp', foto_lebar: [800] })]
  }));
  assert.match(isi, /class="spanduk-geser"/);
  assert.match(isi, /class="geser-rel spanduk-rel"/);
  assert.match(isi, /aria-label="Spanduk berikutnya" hidden/);
});

test('spanduk bergulir muncul di bawah bagian Eksklusif', function () {
  const html = RENDER.beranda(data({
    seksi: [
      seksi({ id: 9, blok: 'eksklusif', judul: 'Eksklusif di toko kami' }),
      seksi({ id: 2, blok: 'alasan', urutan: 1, judul: 'Murni 100%', teks: 'x' }),
      seksi({ id: 10, blok: 'spanduk-geser', judul: 'Promo', foto_path: 'a.webp', foto_lebar: [800] })
    ]
  }));
  assert.ok(html.indexOf('class="eksklusif"') < html.indexOf('class="spanduk-geser"'));
});

// Tiap halaman butuh tepat satu h1. Pembaca layar memakainya untuk melompat ke
// isi utama, dan mesin pencari memakainya untuk tahu halaman itu tentang apa.
// /shop/ dan halaman kategori sempat tidak punya sama sekali: judulnya dipasang
// sebagai h2 karena bentuknya meniru kepala bagian di halaman depan, dan di
// sana h1-nya memang milik hero.
function hitungTag(html, tag) {
  return (html.match(new RegExp('<' + tag + '[ >]', 'g')) || []).length;
}

test('halaman katalog punya tepat satu h1', function () {
  const html = RENDER.shop(data(), null);
  assert.strictEqual(hitungTag(html, 'h1'), 1);
  assert.match(html, /<h1>Semua kopi yang kami sangrai<\/h1>/);
});

test('halaman kategori punya tepat satu h1 berisi nama kategorinya', function () {
  const d = data();
  const html = RENDER.shop(d, d.kategori[0]);
  assert.strictEqual(hitungTag(html, 'h1'), 1);
  assert.match(html, /<h1>Kopi Arabika<\/h1>/);
});

test('halaman produk tetap punya tepat satu h1', function () {
  const d = data();
  assert.strictEqual(hitungTag(RENDER.produk(d, d.produk[0]), 'h1'), 1);
});

test('halaman depan punya tepat satu h1, dan itu milik hero', function () {
  const html = RENDER.beranda(data({
    seksi: [seksi({ id: 1, blok: 'hero', judul: 'GEMEOS COFFEE' })]
  }));
  assert.strictEqual(hitungTag(html, 'h1'), 1);
});

// Pemilik memilih tidak memajang alamat (2026-12-17): blok lokasi tetap ada,
// tapi isinya cuma nama toko dan tombol WhatsApp. Judul "Kunjungi / Tempat
// kami" di atas blok tanpa alamat mengajak orang datang ke tempat yang tidak
// disebutkan -- judulnya harus ikut berubah jadi ajakan menghubungi.
test('blok lokasi tanpa alamat berjudul ajakan menghubungi, bukan "Tempat kami"', function () {
  const html = RENDER.beranda(data({
    seksi: [
      seksi({ id: 1, blok: 'lokasi', urutan: 1, judul: 'Gemeos Coffee',
              tombol2_label: 'WhatsApp', tombol2_url: 'https://wa.me/620000' })
    ]
  }));
  assert.match(html, /class="lokasi"/);
  assert.doesNotMatch(html, /Tempat kami/);
  assert.doesNotMatch(html, />Kunjungi</);
  assert.match(html, /<h2>Hubungi kami<\/h2>/);
  assert.match(html, /href="https:\/\/wa\.me\/620000"/);
});

test('blok lokasi yang memuat alamat tetap berjudul "Tempat kami"', function () {
  const html = RENDER.beranda(data({
    seksi: [
      seksi({ id: 1, blok: 'lokasi', urutan: 1, judul: 'Roastery', teks: 'Jalan Contoh 1' })
    ]
  }));
  assert.match(html, /<h2>Tempat kami<\/h2>/);
});

// -- Kaki keranjang: langsung ke WhatsApp ----------------------------------
//
// Pemilik memilih (2026-12-17) pesanan ditutup di WhatsApp, bukan lewat
// halaman alamat. Tombol utama keranjang dulu "Isi alamat pengiriman" ke
// /checkout/, dan WhatsApp cuma tautan kecil di bawahnya -- pembeli yang
// sudah memilih kopi masih harus mengisi formulir dulu. Sekarang tombol
// utamanya membuka WhatsApp berisi seluruh pesanan, dan ongkir disebut di chat.

const RINGKAS_KERANJANG = {
  baris: [{ nama: 'Kopi Robusta Puntang', ukuran: '250g Premium', giling: 'Gilingan Halus',
            qty: 2, harga: 61000, subtotal: 122000 }],
  total: 122000
};

test('kaki keranjang: tombol utama membuka WhatsApp berisi pesanannya', function () {
  const html = RENDER.kakiKeranjang(RINGKAS_KERANJANG, 'https://wa.me/628815865698');
  const tombol = html.match(/<a class="tombol amber"[^>]*>[^<]*<\/a>/);
  assert.ok(tombol, 'tombol utama harus ada');
  assert.match(tombol[0], /href="https:\/\/wa\.me\/628815865698\?text=/);
  assert.match(tombol[0], /WhatsApp/);
  assert.match(tombol[0], /target="_blank" rel="noopener"/);
  const teks = decodeURIComponent(tombol[0].match(/text=([^"]*)"/)[1]);
  assert.match(teks, /Kopi Robusta Puntang 250g Premium \(Gilingan Halus\) x2/);
  assert.match(teks, /Total: Rp122\.000/);
});

test('kaki keranjang: tidak lagi mengarah ke halaman isi alamat', function () {
  const html = RENDER.kakiKeranjang(RINGKAS_KERANJANG, 'https://wa.me/628815865698');
  assert.doesNotMatch(html, /href="\/checkout\/"/);
  assert.doesNotMatch(html, /Isi alamat pengiriman/);
  assert.match(html, /ongkir/i, 'pembeli tetap diberi tahu total belum termasuk ongkir');
  assert.match(html, /href="\/shop\/"[^>]*>Tambah kopi lain/);
});

test('kaki keranjang tanpa nomor WhatsApp jatuh ke halaman Kontak', function () {
  const html = RENDER.kakiKeranjang(RINGKAS_KERANJANG, '');
  assert.match(html, /<a class="tombol amber" href="\/kontak\/"/);
  assert.doesNotMatch(html, /href="\/checkout\/"/);
});

// -- Original yang dipesan biji dihargai seperti Premium -------------------
//
// Original adalah biji pecah hasil sortir; yang utuh adalah Premium. Pembeli
// yang memilih ukuran Original tapi gilingan "Biji" sebenarnya meminta biji
// utuh, jadi harganya harga Premium ukuran yang sama (keputusan pemilik,
// 2026-12-17). Pasangannya dicari lewat label ukuran di produk yang sama:
// "200 g Original" berpasangan dengan "200 g Premium". Produk yang tidak
// punya pasangan Premium -- Commodity Blend -- tidak terpengaruh.

function katalogGrade() {
  return {
    produk: [
      { id: 3, nama: 'Kopi Arabika Puntang', slug: 'arabika', foto: null },
      { id: 5, nama: 'Commodity Blend', slug: 'commodity', foto: null }
    ],
    varian: [
      { id: 5, produk_id: 3, label_ukuran: '200 g Original', harga: 58000, stok: null },
      { id: 32, produk_id: 3, label_ukuran: '200 g Premium', harga: 81000, stok: null },
      { id: 21, produk_id: 3, label_ukuran: '1kg Original', harga: 122000, stok: null },
      { id: 40, produk_id: 3, label_ukuran: '1kg Premium', harga: 147000, stok: null },
      { id: 14, produk_id: 5, label_ukuran: '200 g', harga: 68000, stok: null }
    ]
  };
}

test('biji: Original yang dipesan biji memakai harga Premium ukuran yang sama', function () {
  const r = RENDER.ringkasKeranjang(katalogGrade(), [{ v: 5, q: 2, g: 'Biji' }, { v: 21, q: 1, g: 'Biji' }]);
  assert.strictEqual(r.baris[0].harga, 81000);
  assert.strictEqual(r.baris[0].subtotal, 162000);
  assert.strictEqual(r.baris[1].harga, 147000, 'label tanpa spasi (1kg) juga berpasangan');
  assert.strictEqual(r.total, 162000 + 147000);
  assert.ok(r.baris[0].hargaBiji, 'baris ditandai supaya keranjang bisa menjelaskan harganya');
});

test('biji: Original yang digiling tetap harga Original', function () {
  const r = RENDER.ringkasKeranjang(katalogGrade(), [{ v: 5, q: 1, g: 'Gilingan Halus' }, { v: 5, q: 1, g: null }]);
  assert.strictEqual(r.baris[0].harga, 58000);
  assert.strictEqual(r.baris[1].harga, 58000);
  assert.ok(!r.baris[0].hargaBiji);
});

test('biji: Premium dan produk tanpa pasangan Premium tidak berubah', function () {
  const r = RENDER.ringkasKeranjang(katalogGrade(), [{ v: 32, q: 1, g: 'Biji' }, { v: 14, q: 1, g: 'Biji' }]);
  assert.strictEqual(r.baris[0].harga, 81000);
  assert.strictEqual(r.baris[1].harga, 68000);
});

test('biji: tombol ukuran Original membawa harga Premium pasangannya', function () {
  const d = data({
    varian: [
      { id: 5, produk_id: 1, sku: '10200', label_ukuran: '200 g Original', harga: 58000, harga_coret: null, stok: null },
      { id: 32, produk_id: 1, sku: '11200', label_ukuran: '200 g Premium', harga: 81000, harga_coret: null, stok: null }
    ]
  });
  const html = RENDER.produk(d, d.produk[0]);
  assert.match(html, /data-varian="5" data-harga="58000"[^>]*data-harga-biji="81000"/);
  assert.doesNotMatch(html, /data-varian="32"[^>]*data-harga-biji=/);
});

// -- Marketplace: bukan cuma TikTok Shop (2026-12-17) ----------------------
//
// Toko ini juga berjualan di Shopee, Tokopedia, dan Lazada. Pembeli yang
// terbiasa di salah satunya harus bisa langsung ke sana dari halaman produk,
// bukan dipaksa ke satu marketplace saja.

test('daftar marketplace memuat Shopee, Tokopedia, Lazada, dan TikTok Shop', function () {
  const nama = RENDER.MARKETPLACES.map(function (m) { return m.nama; });
  ['Shopee', 'Tokopedia', 'Lazada', 'TikTok Shop'].forEach(function (n) {
    assert.ok(nama.indexOf(n) !== -1, n + ' tidak ada di daftar');
  });
  RENDER.MARKETPLACES.forEach(function (m) {
    assert.match(m.url, /^https:\/\//);
    assert.doesNotMatch(m.url, /utm_|spm=|entryPoint/, 'tautan ' + m.nama + ' masih membawa parameter pelacak');
  });
});

test('halaman produk menawarkan semua marketplace, membuka tab baru', function () {
  const d = data();
  const html = RENDER.produk(d, d.produk[0]);
  RENDER.MARKETPLACES.forEach(function (m) {
    const pola = new RegExp('href="' + m.url.replace(/[.?/]/g, '\\$&') + '" target="_blank" rel="noopener"[^>]*>' + m.nama + '<');
    assert.match(html, pola, 'tombol ' + m.nama + ' hilang dari halaman produk');
  });
});

test('produk habis tidak menawarkan marketplace mana pun', function () {
  const d = data();
  d.varian.forEach(function (v) { v.stok = 0; });
  const html = RENDER.produk(d, d.produk[0]);
  RENDER.MARKETPLACES.forEach(function (m) {
    assert.ok(html.indexOf(m.url) === -1, m.nama + ' masih ditawarkan padahal stok habis');
  });
});

test('hero mengarah ke daftar marketplace, bukan satu toko saja', function () {
  const html = RENDER.beranda(data());
  assert.match(html, /href="\/kontak\/#marketplace"/);
  assert.doesNotMatch(html, /Toko TikTok Shop/);
});

// -- Yang disembunyikan pemilik tidak boleh tayang -------------------------
//
// build.js dulu menyerahkan urusan ini ke RLS: kunci publik cuma melihat baris
// aktif. Sejak dashboard v2 dibuka tanpa login (kebijakan akses_tanpa_login),
// kunci yang sama melihat semua baris, dan testimoni yang sudah disembunyikan
// pemilik tetap tayang setelah diterbitkan (2026-12-17). Penyaringnya sekarang
// di sini, tidak bergantung pada izin database.

test('saringAktif membuang baris yang disembunyikan', function () {
  const d = RENDER.saringAktif(data({
    produk: [
      { id: 1, slug: 'a', nama: 'Tampil', aktif: true, opsi_giling: [] },
      { id: 2, slug: 'b', nama: 'Disembunyikan', aktif: false, opsi_giling: [] }
    ],
    varian: [
      { id: 10, produk_id: 1, label_ukuran: '200 g', harga: 1000, aktif: true },
      { id: 11, produk_id: 1, label_ukuran: '1 kg', harga: 5000, aktif: false },
      { id: 20, produk_id: 2, label_ukuran: '200 g', harga: 1000, aktif: true }
    ],
    seksi: [
      seksi({ id: 1, blok: 'testimoni', urutan: 1, teks: 'Tampil', aktif: true }),
      seksi({ id: 2, blok: 'testimoni', urutan: 2, teks: 'Disembunyikan', aktif: false })
    ],
    kategori: [
      { id: 1, nama: 'Arabika', slug: 'arabika', urutan: 1, aktif: true },
      { id: 2, nama: 'Lama', slug: 'lama', urutan: 2, aktif: false }
    ],
    produkKategori: [{ produk_id: 1, kategori_id: 1 }, { produk_id: 2, kategori_id: 1 }]
  }));
  assert.deepEqual(d.produk.map(function (p) { return p.id; }), [1]);
  assert.deepEqual(d.varian.map(function (v) { return v.id; }), [10], 'varian mati dan varian milik produk mati ikut dibuang');
  assert.deepEqual(d.seksi.map(function (s) { return s.id; }), [1]);
  assert.deepEqual(d.kategori.map(function (k) { return k.id; }), [1]);
  assert.deepEqual(d.produkKategori.map(function (x) { return x.produk_id; }), [1]);
});

test('testimoni yang disembunyikan tidak tayang di beranda', function () {
  const html = RENDER.beranda(RENDER.saringAktif(data({
    seksi: [seksi({ id: 2, blok: 'testimoni', urutan: 1, teks: 'Kopinya enak', judul: 'R***a', aktif: false })]
  })));
  assert.doesNotMatch(html, /Kopinya enak/);
  assert.doesNotMatch(html, /class="testimoni"/);
});

test('baris tanpa kolom aktif dianggap tampil', function () {
  const d = RENDER.saringAktif(data());
  assert.strictEqual(d.produk.length, 1);
  assert.strictEqual(d.varian.length, 2);
});

// -- FAQ dari database, bisa disunting di /admin (2026-12-21) ---------------
//
// Dulu isi FAQ tertulis di konten.js, jadi tiap jawaban yang berubah harus
// lewat kode. Sekarang satu baris web_seksi (halaman 'faq', blok 'tanya') satu
// pertanyaan: judul = pertanyaan, teks = jawaban, subjudul = kelompoknya.

function tanya(id, urutan, kelompok, q, a, aktif) {
  return seksi({ id: id, halaman: 'faq', blok: 'tanya', urutan: urutan,
                 subjudul: kelompok, judul: q, teks: a, aktif: aktif !== false });
}

const WA = 'https://wa.me/628815865698';

test('FAQ dikelompokkan menurut kelompoknya, sesuai urutan', function () {
  const html = RENDER.faq(data({ seksi: [
    tanya(1, 1, 'Tentang kopinya', 'Apakah halal?', 'Ya, bersertifikat halal.'),
    tanya(2, 2, 'Tentang kopinya', 'Berapa lama tahan?', 'Biji 3 bulan, bubuk 1 bulan.'),
    tanya(3, 3, 'Pesan dan pengiriman', 'Kapan dikirim?', 'Dalam 1 sampai 3 hari kerja.')
  ] }), WA);
  assert.match(html, /<h1>Pertanyaan yang Sering Ditanyakan<\/h1>/);
  assert.match(html, /<h2 id="tentang-kopinya">Tentang kopinya<\/h2>[\s\S]*Apakah halal\?[\s\S]*Berapa lama tahan\?[\s\S]*<h2 id="pesan-dan-pengiriman">Pesan dan pengiriman<\/h2>[\s\S]*Kapan dikirim\?/);
  assert.match(html, /<details class="tanya"><summary>Apakah halal\?<\/summary><p>Ya, bersertifikat halal\.<\/p><\/details>/);
  assert.match(html, new RegExp('href="' + WA.replace(/[./]/g, '\\$&') + '"'));
});

test('FAQ: teks dari admin di-escape, baris tanpa pertanyaan atau jawaban dilewati', function () {
  const html = RENDER.faq(data({ seksi: [
    tanya(1, 1, null, 'Pakai <b>tag</b>?', 'Jawaban & "kutip"'),
    tanya(2, 2, null, 'Belum dijawab?', null),
    tanya(3, 3, null, null, 'Jawaban tanpa pertanyaan')
  ] }), WA);
  assert.match(html, /Pakai &lt;b&gt;tag&lt;\/b&gt;\?/);
  assert.doesNotMatch(html, /<b>tag<\/b>/);
  assert.doesNotMatch(html, /Belum dijawab/);
  assert.doesNotMatch(html, /Jawaban tanpa pertanyaan/);
});

test('FAQ yang disembunyikan tidak tayang', function () {
  const html = RENDER.faq(RENDER.saringAktif(data({ seksi: [
    tanya(1, 1, 'A', 'Tampil?', 'Ya tampil.'),
    tanya(2, 2, 'A', 'Rahasia?', 'Disembunyikan.', false)
  ] })), WA);
  assert.match(html, /Tampil\?/);
  assert.doesNotMatch(html, /Rahasia\?/);
});

test('FAQ kosong tetap punya halaman yang jujur dan jalan ke WhatsApp', function () {
  const html = RENDER.faq(data({ seksi: [] }), WA);
  assert.match(html, /<h1>Pertanyaan yang Sering Ditanyakan<\/h1>/);
  assert.match(html, /wa\.me/);
  assert.doesNotMatch(html, /<details/);
});

test('data terstruktur FAQPage mengikuti isi FAQ', function () {
  const j = RENDER.faqJsonld(data({ seksi: [
    tanya(1, 1, 'A', 'Apakah halal?', 'Ya.'),
    tanya(2, 2, 'A', 'Tanpa jawaban?', null)
  ] }));
  assert.strictEqual(j['@type'], 'FAQPage');
  assert.strictEqual(j.mainEntity.length, 1);
  assert.strictEqual(j.mainEntity[0].name, 'Apakah halal?');
  assert.strictEqual(j.mainEntity[0].acceptedAnswer.text, 'Ya.');
  assert.strictEqual(RENDER.faqJsonld(data({ seksi: [] })), null);
});

// ---------------------------------------------------------------------------
// Spanduk bergulir berganti sendiri (diminta pemilik 2026-12-24)
// ---------------------------------------------------------------------------
// etalase.js yang menjalankan jamnya; yang diuji di sini aturan ke mana
// barisannya bergeser tiap kali berganti.

test('spanduk bergulir maju satu spanduk, lalu kembali ke awal dari yang terakhir', function () {
  const berikut = RENDER.posisiSpandukBerikut;
  // Tiga spanduk selebar 1000, layar 1000: ujung geser di 2000.
  assert.strictEqual(berikut(0, 3000, 1000, 1000), 1000);
  assert.strictEqual(berikut(1000, 3000, 1000, 1000), 2000);
  assert.strictEqual(berikut(2000, 3000, 1000, 1000), 0, 'dari yang terakhir kembali ke awal');
});

test('spanduk bergulir tidak berhenti di tengah dua spanduk', function () {
  const berikut = RENDER.posisiSpandukBerikut;
  // Digeser jari setengah jalan lalu dilepas: lanjut ke spanduk utuh berikutnya.
  assert.strictEqual(berikut(480, 3000, 1000, 1000), 1000);
  // Pecahan piksel dari peramban tidak dianggap belum sampai ujung.
  assert.strictEqual(berikut(1999.5, 3000, 1000, 1000), 0);
  // Celah antarspanduk ikut dihitung dalam langkahnya.
  assert.strictEqual(berikut(0, 3036, 1000, 1018), 1018);
});

test('satu spanduk, atau barisan yang tidak bisa digeser, tidak berganti sama sekali', function () {
  const berikut = RENDER.posisiSpandukBerikut;
  assert.strictEqual(berikut(0, 1000, 1000, 1000), null);
  assert.strictEqual(berikut(0, 3000, 1000, 0), null);
});

// ---------------------------------------------------------------------------
// Temuan pemeriksaan menyeluruh (2026-12-25)
// ---------------------------------------------------------------------------

function dataBiji(giling) {
  return data({
    produk: [Object.assign({}, data().produk[0], { opsi_giling: giling })],
    varian: [
      { id: 5, produk_id: 1, sku: '10200', label_ukuran: '200 g Original', harga: 58000, harga_coret: 70000, stok: null },
      { id: 32, produk_id: 1, sku: '11200', label_ukuran: '200 g Premium', harga: 81000, harga_coret: null, stok: null }
    ]
  });
}

// Gilingan yang terpilih saat halaman dibuka adalah yang pertama, dan itu
// hampir selalu "Biji". Harga besarnya dulu tetap harga Original dan baru
// berganti ke harga Premium setelah "Biji" diklik lagi -- sementara keranjang
// langsung menagih harga Premium. Pembeli melihat Rp58.000, menekan Tambah ke
// keranjang, lalu mendapati Rp81.000.
test('harga awal halaman produk mengikuti gilingan yang terpilih: Original + Biji = harga Premium', function () {
  const d = dataBiji(['Biji', 'Gilingan Halus']);
  const html = RENDER.produk(d, d.produk[0]);
  // Markupnya sama dengan yang ditulis etalase.js saat gilingan diklik, dan
  // harga coret Original tidak ikut: yang dibayar harga Premium.
  assert.match(html, /id="harga-tampil"><b>Rp81\.000<\/b><span class="plat">Biji utuh &middot; harga Premium<\/span><\/p>/);
});

test('harga awal tetap harga Original kalau gilingan pertama bukan Biji', function () {
  const d = dataBiji(['Gilingan Halus', 'Biji']);
  const html = RENDER.produk(d, d.produk[0]);
  assert.match(html, /id="harga-tampil"><b>Rp58\.000<\/b><s>Rp70\.000<\/s><\/p>/);
});

// Harga coret yang tidak lebih tinggi dari harga jual bukan diskon. Admin
// menolaknya, tapi baris lama atau suntingan langsung di database masih bisa
// membawanya -- dan toko yang mencoret Rp63.100 dengan Rp50.000 sambil
// memasang tanda "Diskon" terbaca seperti harga naik.
test('harga coret yang tidak lebih tinggi dari harga jual tidak ditampilkan sebagai diskon', function () {
  const d = data();
  d.varian[0].harga_coret = 50000;    // di bawah 63.100
  d.varian[1].harga_coret = 111900;   // sama persis dengan harganya
  const html = RENDER.produk(d, d.produk[0]);
  assert.doesNotMatch(html, /<s>/);
  assert.match(html, /data-varian="10" data-harga="63100" data-coret=""/);
  assert.match(html, /data-varian="11" data-harga="111900" data-coret=""/);
  assert.doesNotMatch(RENDER.shop(d, null), /Diskon/);
});

test('harga coret yang sah tetap dicoret dan memasang tanda Diskon', function () {
  const d = data();
  d.varian[0].harga_coret = 70000;
  assert.match(RENDER.produk(d, d.produk[0]), /<b>Rp63\.100<\/b><s>Rp70\.000<\/s>/);
  assert.match(RENDER.shop(d, null), /Diskon/);
});

// Foto utama halaman produk ada di layar pertama. Dengan loading="lazy"
// browser menundanya sampai tata letak selesai dihitung, jadi foto terbesar
// di halaman justru datang paling akhir. Jempol di bawahnya dan kartu katalog
// tetap malas.
test('foto utama halaman produk dimuat segera; jempol dan kartu tetap malas', function () {
  const d = data({ foto: [
    { id: 1, produk_id: 1, path: '1/a', urutan: 0, lebar_tersedia: [400, 800] },
    { id: 2, produk_id: 1, path: '1/b', urutan: 1, lebar_tersedia: [400, 800] }
  ] });
  const html = RENDER.produk(d, d.produk[0]);
  const utama = html.match(/id="galeri-utama">[\s\S]*?<img[^>]*>/)[0];
  assert.doesNotMatch(utama, /loading="lazy"/);
  assert.match(utama, /fetchpriority="high"/);
  assert.match(html.slice(html.indexOf('galeri-kecil')), /loading="lazy"/);
  assert.match(RENDER.shop(d, null), /class="kartu"[\s\S]*?loading="lazy"/);
});

// Alamat yang tidak ada dulu dijawab halaman depan dengan status 200:
// Cloudflare Pages memperlakukan situs tanpa 404.html sebagai aplikasi satu
// halaman. Pembeli dari tautan produk yang slug-nya sudah diganti mendarat di
// halaman depan tanpa tahu kenapa.
test('halaman tidak ditemukan mengatakannya dan mengantar ke katalog', function () {
  const html = RENDER.tidakDitemukan();
  assert.match(html, /<h1>[^<]*tidak ditemukan/i);
  assert.match(html, /href="\/shop\/"/);
  assert.match(html, /href="\/"/);
});
