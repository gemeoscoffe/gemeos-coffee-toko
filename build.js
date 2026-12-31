/**
 * Membangun etalase jadi halaman HTML utuh sebelum di-deploy.
 *
 * Sebelumnya halaman dikirim kosong lalu diisi JavaScript di browser. Google
 * bisa menjalankan JavaScript, tapi antrean render-nya lambat dan tidak
 * dijamin -- dan perayap WhatsApp, Instagram, serta TikTok tidak menjalankannya
 * sama sekali. Di Indonesia tautan produk paling sering menyebar lewat
 * WhatsApp, jadi halaman yang isinya baru muncul setelah JS berjalan sama saja
 * dengan tautan tanpa judul, tanpa foto, tanpa harga.
 *
 * Sekarang tiap produk dan tiap kategori punya berkas HTML sendiri, lengkap
 * dengan judul, deskripsi, kartu berbagi, dan data terstruktur. JavaScript
 * tinggal mengurus pilihan ukuran dan galeri -- kalau tidak jalan sekali pun,
 * halamannya tetap terbaca dan tetap bisa dibeli.
 *
 * Dijalankan Cloudflare Pages tiap build: `node build.js`, keluarannya `dist`.
 */

const fs = require('fs');
const path = require('path');
const RENDER = require('./public/render.js');
const KONTEN = require('./konten.js');
const { aturanTerusan } = require('./alamat.js');

const PUBLIK = path.join(__dirname, 'public');
const KELUAR = path.join(__dirname, 'dist');

const SUPABASE_URL = 'https://mclqymgegppqhtqjemgm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ZR1oXwo0ESAafoFA2ka8Pw_hBQeT6LI';
const BASIS_FOTO = SUPABASE_URL + '/storage/v1/object/public/produk';

// Alamat kanonis. Selama domain sungguhan belum dipasang, ini kosong -- dan itu
// yang membuat seluruh situs ditandai noindex di bawah. Peringkat pencarian
// menempel ke alamat: kalau alamat sementara ini terlanjur diindeks lalu toko
// pindah ke domain sendiri, hitungannya mulai dari nol. Lebih baik belum
// terindeks sama sekali daripada terindeks di alamat yang akan ditinggalkan.
const SITE_URL = (process.env.SITE_URL || '').replace(/\/+$/, '');
const BOLEH_INDEKS = SITE_URL !== '';
// Bukan CF_PAGES_URL: itu alamat satu deploy (https://616d01e8.gemeos-...),
// yang berganti tiap kali Terbitkan ditekan. Alamat kanonis, og:url, dan
// sitemap yang menunjuk ke sana berpindah-pindah sendiri.
const BASIS = SITE_URL || 'https://gemeoscoffee.pages.dev';

const NAMA_TOKO = 'Gemeos Coffee';

// Alamat yang dilihat pembeli. Sengaja berbeda dari email yang dipakai masuk ke
// /admin -- yang itu ada di tabel app_users dan tidak boleh ikut berubah kalau
// alamat layanan pelanggan diganti. Definisinya tinggal di konten.js, satu
// tempat dengan halaman Kontak yang menyebutkannya.
const EMAIL_TOKO = KONTEN.kontak.email;
const WA_TOKO = KONTEN.kontak.whatsapp;

// Token Cloudflare Web Analytics. Memang ikut terkirim di HTML tiap halaman --
// itu cara kerjanya, dan tidak membuka apa pun kalau dipakai orang lain.
//
// Dipilih karena tidak memakai cookie dan tidak melacak orang per orang, jadi
// tidak butuh spanduk persetujuan yang menghalangi pembeli sebelum mereka
// sempat melihat kopinya.
//
// Waktu domain sungguhan dipasang, hostname-nya harus ditambahkan di
// Cloudflare → Web Analytics → Manage site; kalau tidak, kunjungan di domain
// baru tidak terhitung.
const ANALYTICS_TOKEN = '1ce0cd62d48c44f8b5955deee4e03d77';

// ---------------------------------------------------------------------------
// Ambil katalog
// ---------------------------------------------------------------------------

async function ambil(tabel, kueri) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + tabel + '?' + kueri, {
    headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY }
  });
  if (!res.ok) throw new Error(tabel + ' gagal dibaca: ' + res.status + ' ' + (await res.text()).slice(0, 200));
  return res.json();
}

async function ambilKatalog() {
  const [produk, varian, foto, seksi, kategori, produkKategori, zona, diskon] = await Promise.all([
    ambil('web_produk', 'select=*&order=urutan,nama'),
    ambil('web_varian', 'select=*&order=produk_id,urutan,label_ukuran'),
    ambil('web_foto', 'select=*&order=produk_id,urutan'),
    ambil('web_seksi', 'select=*&order=halaman,blok,urutan'),
    ambil('web_kategori', 'select=*&order=urutan,nama'),
    ambil('web_produk_kategori', 'select=*'),
    ambil('web_ongkir_zona', 'select=*&order=urutan,nama'),
    ambil('web_diskon', 'select=*&order=id')
  ]);
  // Dulu kunci publishable hanya melihat baris aktif lewat RLS. Sejak dashboard
  // v2 dibuka tanpa login, kunci yang sama melihat semua baris, jadi yang
  // disembunyikan pemilik disaring sendiri lewat RENDER.saringAktif().
  //
  // Promo dihitung sesudahnya, menurut tanggal hari ini di WIB. Promo yang mulai
  // atau berakhir di tengah malam diterbitkan sendiri oleh jadwal di database
  // (migrasi 0070 di repo v2), jadi halamannya tidak menunggu tombol Terbitkan.
  return RENDER.terapkanPromo(RENDER.saringAktif({ produk, varian, foto, seksi, kategori, produkKategori,
           zona, diskon, basisFoto: BASIS_FOTO }), RENDER.hariWib(Date.now()));
}

// ---------------------------------------------------------------------------
// Rangka halaman
// ---------------------------------------------------------------------------

function salinFolder(dari, ke) {
  fs.mkdirSync(ke, { recursive: true });
  for (const isi of fs.readdirSync(dari, { withFileTypes: true })) {
    const a = path.join(dari, isi.name);
    const b = path.join(ke, isi.name);
    if (isi.isDirectory()) salinFolder(a, b);
    else fs.copyFileSync(a, b);
  }
}

function tulis(alamatRelatif, isi) {
  const tujuan = alamatRelatif === '/'
    ? path.join(KELUAR, 'index.html')
    : path.join(KELUAR, alamatRelatif.replace(/^\/|\/$/g, ''), 'index.html');
  fs.mkdirSync(path.dirname(tujuan), { recursive: true });
  fs.writeFileSync(tujuan, isi, 'utf8');
}

// Kategori untuk menu di kepala halaman. Diisi begitu katalog termuat.
let KATEGORI_MENU = [];

// Promo yang sedang berjalan, untuk pita di atas halaman depan.
let PROMO_PITA = [];

const WA_PATH = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15' +
  '-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475' +
  '-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52' +
  '.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207' +
  '-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297' +
  '-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487' +
  '.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413' +
  '.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 ' +
  '01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 ' +
  '4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 ' +
  '5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 ' +
  '11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005' +
  'c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';

function glifWa() {
  return '<svg class="glif-wa" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + WA_PATH + '"/></svg>';
}

// Bilah paling atas. Tiga hal yang memang dijanjikan toko, masing-masing
// menuju halaman yang menjelaskannya.
function bilahJanji() {
  return '<div class="siar"><div class="wrap">' +
    [['perisai', 'Jaminan Uang Kembali 100%', '/keuntungan/#jaminan'], ['truk', 'Kirim Seluruh Indonesia', '/keuntungan/#ongkir'],
     ['lencana', 'Bersertifikat Halal', '/keuntungan/#asli']].map(function (x) {
      return '<a href="' + x[2] + '">' + RENDER.ikon(x[0]) + x[1] + '</a>';
    }).join('') + '</div></div>\n';
}

// Kepala halaman: logo, kategori, kotak cari, lalu tiga tombol. Kotak carinya
// formulir biasa ke /shop/ -- jalan tanpa JavaScript -- dan di halaman yang
// memuat katalog, etalase.js menyaring selagi diketik.
//
// Tombol bundar hijau menuju Kontak, bukan akun: toko ini tidak punya akun
// pembeli, dan ikon orang yang berujung di halaman lain adalah janji palsu.
function kepala(alamat) {
  return '<header class="bar"><div class="wrap">' +
    '<a class="merek" href="/" aria-label="Gemeos Coffee, ke halaman depan">' +
      '<img src="/logo.webp" alt="" width="108" height="128"><span class="merek-tulis"></span></a>' +
    '<details class="menu-kategori"><summary>' + RENDER.ikon('kisi') + '<span>Kategori</span></summary>' +
      '<nav class="menu-isi" aria-label="Kategori"><a href="/shop/"><span class="bulat">' + RENDER.ikon('biji') + '</span>Semua Kopi</a>' +
        KATEGORI_MENU.map(function (k) {
          return '<a href="/kategori/' + RENDER.esc(k.slug) + '/"><span class="bulat">' + RENDER.ikon(RENDER.ikonKategori(k)) +
            '</span>' + RENDER.esc(k.nama) + '</a>';
        }).join('') +
        '<hr><a class="polos" href="/artikel/">Artikel &amp; Panduan</a><a class="polos" href="/tentang/">Tentang Kami</a>' +
        '<a class="polos" href="/reseller/">Jadi Reseller</a><a class="polos" href="/kontak/#marketplace">Toko Marketplace</a>' +
      '</nav></details>' +
    '<form class="cari" action="/shop/" method="get" role="search">' + RENDER.ikon('cari') +
      '<input type="search" name="q" id="cari-produk" placeholder="Cari kopi, ukuran, atau proses..." aria-label="Cari produk" autocomplete="off">' +
      '<button class="cari-suara" type="button" id="cari-suara" aria-label="Cari dengan suara" hidden>' + RENDER.ikon('mikrofon') + '</button>' +
    '</form>' +
    '<div class="bar-aksi">' + tombolTema() +
      '<a class="tautan-keranjang" href="/keranjang/" aria-label="Keranjang"' + (alamat === '/keranjang/' ? ' aria-current="page"' : '') + '>' +
        RENDER.ikon('troli') + '<span class="jumlah-keranjang" data-jumlah-keranjang id="jumlah-keranjang" hidden></span></a>' +
      '<a class="bulat-hijau" href="/kontak/" aria-label="Hubungi kami">' + RENDER.ikon('chat') + '</a>' +
    '</div>' +
  '</div></header>\n';
}

// Pita berjalan di bawah kepala halaman depan. Isinya digandakan supaya
// ulangannya tidak terputus; salinannya disembunyikan dari pembaca layar.
function pita() {
  const isi = PROMO_PITA.map(function (t) { return [t.ikon, '<b>' + RENDER.esc(t.judul) + '</b>']; }).concat([
    ['seduh', 'Disangrai setelah kamu pesan'], ['truk', '<b>KIRIM</b> ke seluruh Indonesia'],
    ['gunung', 'Biji dari lereng Gunung Puntang'], ['label', 'Harga khusus <a href="/reseller/">reseller</a>'],
    ['lencana', 'Bubuk murni 100%']
  ]).map(function (x) { return '<span>' + RENDER.ikon(x[0]) + x[1] + '</span>'; }).join('<i></i>') + '<i></i>';
  return '<div class="pita"><div class="pita-jalan"><div>' + isi + '</div><div aria-hidden="true" inert>' + isi + '</div>' +
    '<div aria-hidden="true" inert>' + isi + '</div></div></div>\n';
}

function kaki() {
  const kolom = function (judul, isi) {
    return '<details class="kaki-kolom" open><summary>' + judul + '</summary>' + isi.map(function (x) {
      return '<a href="' + RENDER.esc(x[1]) + '"' + (/^https?:/.test(x[1]) ? ' target="_blank" rel="noopener"' : '') + '>' +
        RENDER.esc(x[0]) + '</a>';
    }).join('') + '</details>';
  };
  return '<footer><div class="wrap">' +
    '<div class="kaki-grid">' +
      '<section class="kaki-kontak"><h2>Kontak Kami</h2>' +
        '<a href="mailto:' + EMAIL_TOKO + '">' + RENDER.ikon('surat') + EMAIL_TOKO + '</a>' +
        '<a href="' + WA_TOKO + '" target="_blank" rel="noopener">' + glifWa() + KONTEN.kontak.whatsappTampil + ' <small>(hari kerja)</small></a>' +
        '<p>' + RENDER.ikon('pin') + RENDER.esc(KONTEN.kontak.alamat) + '</p>' +
        '<h2>Ikuti Kami</h2><div class="kaki-sosial">' +
          '<a href="' + KONTEN.kontak.instagram + '" target="_blank" rel="noopener" aria-label="Instagram Gemeos Coffee">' + RENDER.ikon('kamera') + '</a>' +
          '<a href="' + KONTEN.kontak.tiktok + '" target="_blank" rel="noopener" aria-label="TikTok Gemeos Coffee">' + RENDER.ikon('tiktok') + '</a>' +
          '<a href="/kontak/#marketplace" aria-label="Toko marketplace kami">' + RENDER.ikon('toko') + '</a></div>' +
      '</section>' +
      kolom('Belanja', [['Semua Produk', '/shop/']].concat(KATEGORI_MENU.map(function (k) { return [k.nama, '/kategori/' + k.slug + '/']; }))) +
      kolom('Bantuan', [['Info Pengiriman', '/pengiriman/'], ['Pengembalian & Garansi', '/retur/'], ['FAQ', '/faq/'],
        ['Syarat & Ketentuan', '/syarat/'], ['Kebijakan Privasi', '/privasi/'], ['Hubungi Kami', '/kontak/']]) +
      kolom('Tentang Gemeos', [['Tentang Kami', '/tentang/'], ['Keuntungan Belanja', '/keuntungan/'], ['Artikel', '/artikel/'], ['Jadi Reseller', '/reseller/']]) +
      kolom('Marketplace', RENDER.MARKETPLACES.map(function (m) { return [m.nama, m.url]; })) +
    '</div>' +
    '<div class="kaki-bawah"><img src="/logo.webp" alt="" width="108" height="128" loading="lazy">' +
      '<p>&copy; ' + new Date().getFullYear() + ' Gemeos Coffee. Roastery kecil yang menyangrai per pesanan, dari lereng Gunung Puntang, Jawa Barat.</p></div>' +
  '</div></footer>';
}

// Menu yang menempel di dasar layar HP. Tidak ada "Akun" -- toko ini tidak
// punya akun pembeli -- dan tempatnya dipakai Chat, jalur yang memang menutup
// pesanan. Halaman produk memakai bilah tombol belinya sendiri.
function menuBawah(alamat) {
  if (alamat.indexOf('/produk/') === 0) return '';
  const butir = function (ke, ikon, teks, aktif, luar) {
    return '<a href="' + ke + '"' + (aktif ? ' aria-current="page"' : '') + (luar ? ' target="_blank" rel="noopener"' : '') + '>' +
      ikon + '<span>' + teks + '</span></a>';
  };
  const katalog = alamat === '/shop/' || alamat.indexOf('/kategori/') === 0;
  return '<nav class="menu-bawah" aria-label="Menu utama">' +
    butir('/', RENDER.ikon('rumah'), 'Beranda', alamat === '/') +
    butir('/shop/', RENDER.ikon('kisi'), 'Kategori', katalog) +
    butir('/keranjang/', '<span class="mb-troli">' + RENDER.ikon('troli') + '<b data-jumlah-keranjang hidden></b></span>', 'Keranjang', alamat === '/keranjang/') +
    butir(WA_TOKO, RENDER.ikon('chat'), 'Chat', false, true) +
  '</nav>\n';
}

// Pilihan tema dipasang sebelum halaman digambar, bukan sesudah. Kalau ini
// ditunda ke etalase.js yang defer, pengunjung yang memilih mode gelap melihat
// kilatan putih seukuran layar penuh setiap kali pindah halaman.
//
// Bawaannya terang untuk semua orang sejak 30 Desember 2026. Dulu mengikuti
// setelan perangkat; tampilan barunya dirancang terang, dan toko yang rupanya
// berbeda di tiap HP sulit dibicarakan pemiliknya dengan pembeli.
const TEMA_AWAL = '<script>try{if(localStorage.getItem("tema")==="gelap")' +
  'document.documentElement.dataset.tema="gelap";}catch(e){}</' + 'script>\n';

// Tombol tema. Ikonnya tidak ditentukan di sini: kedua-duanya ikut terkirim,
// dan CSS yang memilih mana yang tampil -- karena tema yang berlaku baru
// diketahui di peramban, sedangkan halaman ini dibangun berjam-jam sebelumnya.
function tombolTema() {
  const MATAHARI = '<svg class="ikon-terang" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M4.2 12H2M22 12h-2.2' +
    'M5.6 5.6 7.2 7.2M16.8 16.8l1.6 1.6M18.4 5.6 16.8 7.2M7.2 16.8l-1.6 1.6"/></svg>';

  const BULAN = '<svg class="ikon-gelap" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
    'aria-hidden="true"><path d="M20.5 14.2A8.6 8.6 0 1 1 9.8 3.5a6.9 6.9 0 0 0 10.7 10.7Z"/></svg>';

  return '<button class="tema" type="button" aria-label="Ganti mode terang atau gelap">' +
    MATAHARI + BULAN + '</button>';
}

// WhatsApp melayang karena di toko sekecil ini chat adalah jalur penjualan --
// pertanyaan "masih ada stok?" yang tidak terjawab adalah pesanan yang tidak
// jadi. Di HP disembunyikan CSS: menu bawahnya sudah punya Chat.
//
// Ditaruh sesudah footer supaya urutan Tab tidak terganggu: pengguna papan
// ketik menemukannya di akhir halaman, bukan menabraknya sebelum menu.
function apung() {
  return '<a class="apung-wa" href="' + WA_TOKO + '" target="_blank" rel="noopener" ' +
    'aria-label="Chat penjual lewat WhatsApp">' + glifWa() + '</a>';
}

// Gambar kartu berbagi untuk halaman yang tidak punya gambarnya sendiri --
// keranjang, checkout, dan halaman kebijakan. Diisi foto hero begitu data
// termuat. Dulu jatuhnya ke /og.png, berkas yang tidak pernah ada: Pages
// menjawabnya dengan HTML beranda berstatus 200, jadi tautan tujuh halaman
// itu terkirim ke WhatsApp tanpa gambar sama sekali.
let GAMBAR_BAWAAN = null;

function halaman(opsi) {
  const kanonis = BASIS + opsi.alamat;
  const gambar = opsi.gambar || GAMBAR_BAWAAN;

  return '<!DOCTYPE html>\n' +
    '<html lang="id">\n<head>\n' +
    '<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + RENDER.esc(opsi.judul) + '</title>\n' +
    '<meta name="description" content="' + RENDER.esc(opsi.deskripsi) + '">\n' +
    '<link rel="canonical" href="' + RENDER.esc(kanonis) + '">\n' +
    (BOLEH_INDEKS && !opsi.noindex ? '' : '<meta name="robots" content="noindex, nofollow">\n') +
    '<meta property="og:type" content="' + (opsi.tipe || 'website') + '">\n' +
    '<meta property="og:site_name" content="' + NAMA_TOKO + '">\n' +
    '<meta property="og:locale" content="id_ID">\n' +
    '<meta property="og:title" content="' + RENDER.esc(opsi.judul) + '">\n' +
    '<meta property="og:description" content="' + RENDER.esc(opsi.deskripsi) + '">\n' +
    '<meta property="og:url" content="' + RENDER.esc(kanonis) + '">\n' +
    // Tanpa gambar sama sekali lebih baik daripada alamat gambar yang rusak.
    (gambar ? '<meta property="og:image" content="' + RENDER.esc(gambar) + '">\n' : '') +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<meta name="color-scheme" content="light dark">\n' +
    TEMA_AWAL +
    '<link rel="icon" href="/ikon-64.png" type="image/png">\n<link rel="apple-touch-icon" href="/ikon-180.png">\n' +
    // Outfit (lisensi terbuka OFL), bentuknya paling dekat dengan tulisan di
    // logo. display=swap: teks langsung
    // tampil dengan huruf sistem lalu berganti begitu hurufnya termuat, bukan
    // halaman kosong menunggu berkas huruf.
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap">\n' +
    '<link rel="stylesheet" href="/etalase.css">\n' +
    (opsi.jsonld ? '<script type="application/ld+json">' + JSON.stringify(opsi.jsonld) + '</script>\n' : '') +
    '</head>\n<body' + (opsi.alamat.indexOf('/produk/') === 0 ? ' class="ada-bilah-beli"' : '') + '>\n' +
    bilahJanji() +
    kepala(opsi.alamat) +
    (opsi.alamat === '/' ? pita() : '') +
    '<main>' + opsi.isi + '</main>\n' +
    kaki() + '\n' +
    menuBawah(opsi.alamat) +
    apung() + '\n' +
    (opsi.render ? '<script src="/render.js" defer></script>\n' : '') +
    (opsi.peta ? '<script src="/peta.js" defer></script>\n' : '') +
    '<script src="/etalase.js" defer></script>\n' +
    '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" ' +
      'data-cf-beacon=\'{"token":"' + ANALYTICS_TOKEN + '"}\'></script>\n' +
    '</body>\n</html>\n';
}

function halamanTulisan(hal) {
  return '<div class="wrap">' + RENDER.remah([['Beranda', '/'], [hal.judul]]) +
    '<article class="tulisan-halaman"><h1>' + RENDER.esc(hal.judul) + '</h1>' + RENDER.blokTulisan(hal.blok) + '</article></div>';
}

// ---------------------------------------------------------------------------
// Data terstruktur
// ---------------------------------------------------------------------------

function jsonldProduk(data, p) {
  const varian = RENDER.varianDari(data, p.id);
  const foto = RENDER.fotoDari(data, p.id);
  const habis = RENDER.produkHabis(data, p);

  const j = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nama,
    description: RENDER.ringkasan(data, p),
    url: BASIS + '/produk/' + p.slug + '/',
    brand: { '@type': 'Brand', name: NAMA_TOKO },
    category: RENDER.kategoriProduk(data, p.id).map(function (k) { return k.nama; }).join(', ') || undefined
  };
  // Google mengambil gambar ini untuk hasil pencarian, jadi yang diberikan
  // ukuran terbesar yang ada, bukan yang dipakai kartu katalog.
  if (foto.length) j.image = foto.map(function (f) { return RENDER.urlFoto(data.basisFoto, f, 1600); });

  // Satu penawaran per ukuran, karena harganya memang berbeda per ukuran.
  // Menggabungkannya jadi satu rentang membuat harga yang tampil di hasil
  // pencarian tidak pernah cocok dengan yang dilihat pembeli.
  if (varian.length) {
    j.offers = varian.map(function (v) {
      return {
        '@type': 'Offer',
        name: p.nama + ' ' + v.label_ukuran,
        sku: v.sku,
        price: String(Math.round(Number(v.harga))),
        priceCurrency: 'IDR',
        availability: (v.stok !== null && v.stok !== undefined && v.stok <= 0)
          ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
        url: BASIS + '/produk/' + p.slug + '/'
      };
    });
  }
  if (habis) j.offers = j.offers || [];
  return j;
}

function jsonldToko(data) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: NAMA_TOKO,
    description: 'Roastery kopi Arabika dan Robusta dari Gunung Puntang, Jawa Barat.',
    url: BASIS + '/',
    email: EMAIL_TOKO,
    telephone: KONTEN.kontak.whatsappE164,
    currenciesAccepted: 'IDR',
    areaServed: { '@type': 'Country', name: 'Indonesia' },
    makesOffer: data.produk.slice(0, 12).map(function (p) {
      return { '@type': 'Offer', itemOffered: { '@type': 'Product', name: p.nama },
               price: String(Math.round(RENDER.hargaTerendah(data, p))), priceCurrency: 'IDR' };
    })
  };
}

// ---------------------------------------------------------------------------
// Bangun
// ---------------------------------------------------------------------------

async function bangun() {
  const data = Object.assign(await ambilKatalog(), { kenapa: KONTEN.kenapa, artikel: KONTEN.artikel, keuntungan: KONTEN.keuntungan });
  KATEGORI_MENU = RENDER.kategoriDaftar(data);
  PROMO_PITA = data.promo.map(function (p) { return RENDER.tulisanPromo(data, p); });
  console.log('Katalog: ' + data.produk.length + ' produk, ' + data.varian.length +
              ' varian, ' + data.foto.length + ' foto, ' + (data.seksi || []).length + ' seksi');

  fs.rmSync(KELUAR, { recursive: true, force: true });
  salinFolder(PUBLIK, KELUAR);

  const alamat = [];
  const fotoPertama = function (p) {
    const f = RENDER.fotoDari(data, p.id)[0];
    // Kartu berbagi WhatsApp dan Facebook memakai gambar ini; 800 piksel sudah
    // tajam di sana dan tidak membuat pratinjaunya lambat muncul.
    return f ? RENDER.urlFoto(data.basisFoto, f, 800) : null;
  };

  // Kartu berbagi WhatsApp tidak bisa memutar video, jadi yang dikirim adalah
  // gambar pengganti hero kalau pemiliknya sudah memasangnya -- itu frame dari
  // video yang sama. Kalau belum, foto produk pertama: pilihan yang jujur,
  // karena itu memang kopi yang dijual halaman ini.
  const hero = RENDER.seksiSatu(data, 'home', 'hero');
  const fotoHero = hero && hero.foto_path
    ? RENDER.urlFoto(data.basisFoto, { path: hero.foto_path, lebar_tersedia: hero.foto_lebar || [] }, 800)
    : (data.produk.length ? fotoPertama(data.produk[0]) : null);
  GAMBAR_BAWAAN = fotoHero;

  // Beranda
  tulis('/', halaman({
    alamat: '/',
    judul: 'Gemeos Coffee — Kopi Arabika & Robusta Gunung Puntang',
    deskripsi: 'Roastery kopi Arabika dan Robusta dari Gunung Puntang, Jawa Barat. ' +
               'Bubuk murni 100%, pilih gilingan sesuai alat seduhmu, kirim ke seluruh Indonesia.',
    isi: RENDER.beranda(data),
    gambar: fotoHero,
    jsonld: jsonldToko(data),
    // Spanduk bergulir menghitung geserannya dengan RENDER.posisiSpandukBerikut,
    // jadi render.js ikut dimuat di sini. Berkasnya sama dengan yang dipakai
    // keranjang dan checkout: sekali diunduh di halaman depan, sudah tersimpan
    // waktu pembeli membuka keranjang.
    render: true
  }));
  alamat.push({ url: '/', prioritas: '1.0' });

  // Katalog. Sejak halaman depan berubah jadi halaman perkenalan, katalog
  // lengkapnya punya alamat sendiri -- alamat yang bisa dikirim ke pembeli yang
  // memang sudah mau melihat barangnya, bukan ceritanya.
  tulis('/shop/', halaman({
    alamat: '/shop/',
    judul: 'Semua Kopi — Gemeos Coffee',
    deskripsi: 'Seluruh kopi yang kami sangrai: ' +
               data.produk.map(function (p) { return p.nama; }).join(', ') + '.',
    isi: RENDER.shop(data, null),
    gambar: data.produk.length ? fotoPertama(data.produk[0]) : null
  }));
  alamat.push({ url: '/shop/', prioritas: '0.9' });

  // Tentang Kami
  const tentangKepala = RENDER.seksiSatu(data, 'tentang', 'hero');
  tulis('/tentang/', halaman({
    alamat: '/tentang/',
    judul: ((tentangKepala && tentangKepala.judul) || 'Tentang Kami') + ' — Gemeos Coffee',
    deskripsi: (tentangKepala && tentangKepala.teks)
      ? String(tentangKepala.teks).replace(/\s+/g, ' ').slice(0, 155)
      : 'Roastery kecil yang menyangrai per pesanan, dari lereng Gunung Puntang, Jawa Barat.',
    isi: RENDER.tentang(data),
    gambar: tentangKepala && tentangKepala.foto_path
      ? RENDER.urlFoto(data.basisFoto,
          { path: tentangKepala.foto_path, lebar_tersedia: tentangKepala.foto_lebar || [] }, 800)
      : fotoHero
  }));
  alamat.push({ url: '/tentang/', prioritas: '0.5' });

  // Kategori. Slugnya diambil dari barisnya, bukan dihitung ulang dari namanya:
  // mengganti nama kategori tidak boleh diam-diam memindahkan alamatnya dan
  // membuang peringkat yang sudah menempel di sana.
  for (const k of RENDER.kategoriDaftar(data)) {
    const isi = RENDER.produkKategori(data, k.id);
    tulis('/kategori/' + k.slug + '/', halaman({
      alamat: '/kategori/' + k.slug + '/',
      judul: 'Kopi ' + k.nama + ' — Gemeos Coffee',
      deskripsi: 'Pilihan kopi ' + k.nama + ' dari Gemeos Coffee: ' +
                 isi.map(function (p) { return p.nama; }).join(', ') + '.',
      isi: RENDER.shop(data, k),
      gambar: isi.length ? fotoPertama(isi[0]) : null
    }));
    alamat.push({ url: '/kategori/' + k.slug + '/', prioritas: '0.6' });
  }

  // Produk
  for (const p of data.produk) {
    tulis('/produk/' + p.slug + '/', halaman({
      alamat: '/produk/' + p.slug + '/',
      judul: p.nama + ' — ' + RENDER.rp(RENDER.hargaTerendah(data, p)) + ' — Gemeos Coffee',
      deskripsi: RENDER.ringkasan(data, p),
      isi: RENDER.produk(data, p),
      gambar: fotoPertama(p),
      tipe: 'product',
      jsonld: jsonldProduk(data, p)
    }));
    alamat.push({ url: '/produk/' + p.slug + '/', prioritas: '0.9' });
  }

  // Keranjang. Halamannya dibangun kosong dan diisi di peramban -- isinya milik
  // satu pengunjung dan tidak boleh ikut ke berkas yang sama untuk semua orang.
  tulis('/keranjang/', halaman({
    alamat: '/keranjang/',
    judul: 'Keranjang — Gemeos Coffee',
    deskripsi: 'Pesanan yang sudah kamu pilih di Gemeos Coffee.',
    isi: RENDER.keranjang(WA_TOKO),
    // Satu-satunya halaman yang butuh perakit halaman di peramban. Halaman lain
    // sudah jadi sebelum dikirim; keranjang tidak bisa, isinya milik satu orang.
    render: true
  }));

  // Katalog ringkas untuk halaman keranjang. Yang disimpan di peramban hanya id
  // varian dan jumlahnya; nama dan harganya dibaca dari berkas ini setiap kali
  // keranjang dibuka, jadi harga yang berubah tidak pernah tertinggal di
  // keranjang yang mengendap seminggu.
  //
  // Tidak masuk sitemap dan tidak perlu: ini data, bukan halaman.
  tulis('/checkout/', halaman({
    alamat: '/checkout/',
    judul: 'Checkout — Gemeos Coffee',
    deskripsi: 'Isi alamat pengiriman untuk pesanan Gemeos Coffee.',
    isi: RENDER.checkout(WA_TOKO, SUPABASE_URL + '/functions/v1/ongkir'),
    render: true,
    peta: true
  }));

  // Alamat yang tidak cocok dengan berkas mana pun. Dengan 404.html di akar
  // keluaran, Cloudflare Pages menyajikannya dengan status 404; tanpa itu,
  // alamat yang salah dijawab halaman depan dengan status 200. Tidak pernah
  // diindeks, berapa pun nilai SITE_URL.
  fs.writeFileSync(path.join(KELUAR, '404.html'), halaman({
    alamat: '/404.html',
    judul: 'Halaman tidak ditemukan — Gemeos Coffee',
    deskripsi: 'Alamat ini tidak ada di Gemeos Coffee.',
    isi: RENDER.tidakDitemukan(),
    noindex: true
  }));

  fs.writeFileSync(path.join(KELUAR, 'katalog.json'), JSON.stringify({
    produk: data.produk.map(function (p) {
      return { id: p.id, nama: p.nama, slug: p.slug, foto: fotoPertama(p) };
    }),
    varian: data.varian.map(function (v) {
      return { id: v.id, produk_id: v.produk_id, label_ukuran: v.label_ukuran,
               harga: Number(v.harga), stok: v.stok,
               // Berat kirim, bukan berat kopi: yang ini sudah termasuk kemasan
               // dan itulah yang dipakai menghitung ongkir di checkout.
               berat_kirim_g: Number(v.berat_kirim_g || 0) };
    }),
    // Hanya zona yang dilayani yang ikut. Zona mati tidak boleh sampai ke
    // peramban: pembeli di sana tidak perlu melihat pilihan provinsi yang
    // ujungnya menolak dia.
    zona: (data.zona || []).filter(function (z) { return z.aktif; }).map(function (z) {
      // aktif ikut dikirim meski daftarnya sudah disaring. zonaUntuk() memakai
      // kolom itu sebagai penjaga, dan zona yang datang tanpa kolomnya terbaca
      // mati -- artinya tidak ada satu pun provinsi yang bisa ditemukan.
      return { nama: z.nama, provinsi: z.provinsi || [],
               tarif_per_kg: Number(z.tarif_per_kg), aktif: true };
    }),
    gratisOngkirDari: data.gratisOngkirDari
  }), 'utf8');

  // FAQ: isinya dari web_seksi, disunting pemilik di /admin (2026-12-21).
  tulis('/faq/', halaman({
    alamat: '/faq/',
    judul: 'Pertanyaan yang Sering Ditanyakan — Gemeos Coffee',
    deskripsi: 'Beda Original dan Premium, halal, umur simpan, gilingan, cara pesan, dan pengiriman kopi Gemeos Coffee.',
    isi: RENDER.faq(data, WA_TOKO),
    jsonld: RENDER.faqJsonld(data)
  }));
  alamat.push({ url: '/faq/', prioritas: '0.5' });

  tulis('/keuntungan/', halaman({
    alamat: '/keuntungan/',
    judul: 'Keuntungan Belanja — Gemeos Coffee',
    deskripsi: 'Jaminan uang kembali 100%, ongkir yang jelas ke seluruh Indonesia, dan kopi yang disangrai per pesanan langsung dari roastery.',
    isi: RENDER.keuntungan(data)
  }));
  alamat.push({ url: '/keuntungan/', prioritas: '0.5' });

  // Artikel dan panduan kopi, isinya di konten.js.
  tulis('/artikel/', halaman({
    alamat: '/artikel/',
    judul: 'Artikel & Panduan Kopi — Gemeos Coffee',
    deskripsi: 'Panduan gilingan, beda Original dan Premium, cara menyimpan kopi, dan mengenal House Blend.',
    isi: RENDER.artikelDaftar(data)
  }));
  alamat.push({ url: '/artikel/', prioritas: '0.6' });
  for (const a of KONTEN.artikel) {
    const foto = (RENDER.fotoArtikel(data, a, 800, '').match(/src="([^"]+)"/) || [])[1];
    tulis('/artikel/' + a.slug + '/', halaman({
      alamat: '/artikel/' + a.slug + '/',
      judul: a.judul + ' — Gemeos Coffee',
      deskripsi: a.ringkas,
      tipe: 'article',
      isi: RENDER.artikelHalaman(data, a),
      gambar: foto || null
    }));
    alamat.push({ url: '/artikel/' + a.slug + '/', prioritas: '0.6' });
  }

  // Halaman tulisan: pengiriman, retur, syarat, privasi, reseller, kontak.
  // Halaman yang memuat tanya-jawab ikut membawa FAQPage, supaya pertanyaannya
  // bisa tampil langsung di hasil pencarian begitu situs boleh diindeks.
  // Paragraf bertanda gratisOngkir menerangkan ongkir, jadi ikut menyebut
  // promonya selama berjalan.
  const gratis = RENDER.kalimatGratisOngkir(data);
  for (const asal of KONTEN.halaman) {
    const hal = Object.assign({}, asal, { blok: asal.blok.map(function (b) {
      return b.gratisOngkir && gratis ? Object.assign({}, b, { p: b.p + ' ' + gratis }) : b;
    }) });
    const tanya = hal.blok.filter(function (b) { return b.tanya; });
    tulis('/' + hal.slug + '/', halaman({
      alamat: '/' + hal.slug + '/',
      judul: hal.judul + ' — Gemeos Coffee',
      deskripsi: hal.ringkas,
      isi: asal.tata === 'kebijakan' ? RENDER.kebijakan(data, asal, WA_TOKO) : halamanTulisan(hal),
      jsonld: tanya.length ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: tanya.map(function (b) {
          return { '@type': 'Question', name: b.tanya.q,
                   acceptedAnswer: { '@type': 'Answer', text: b.tanya.a } };
        })
      } : null
    }));
    alamat.push({ url: '/' + hal.slug + '/', prioritas: '0.4' });
  }

  const hariIni = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(KELUAR, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    alamat.map(function (a) {
      return '  <url><loc>' + BASIS + a.url + '</loc><lastmod>' + hariIni +
             '</lastmod><priority>' + a.prioritas + '</priority></url>';
    }).join('\n') + '\n</urlset>\n', 'utf8');

  // Halaman kelola tidak pernah pantas masuk hasil pencarian, dan selama
  // alamatnya masih sementara, tidak ada satu pun halaman yang pantas.
  fs.writeFileSync(path.join(KELUAR, 'robots.txt'),
    BOLEH_INDEKS
      ? 'User-agent: *\nDisallow: /admin\n\nSitemap: ' + BASIS + '/sitemap.xml\n'
      : 'User-agent: *\nDisallow: /\n', 'utf8');

  const terusan = aturanTerusan(process.env.CF_PAGES_URL, BASIS);
  if (terusan) fs.writeFileSync(path.join(KELUAR, '_redirects'), terusan, 'utf8');

  console.log('Dibangun ' + alamat.length + ' halaman ke dist/');
  if (terusan) console.log('Alamat lama: semua halaman diteruskan ke ' + BASIS);
  console.log(BOLEH_INDEKS
    ? 'Boleh diindeks, alamat kanonis ' + BASIS
    : 'NOINDEX: SITE_URL belum diisi, jadi seluruh situs ditutup dari mesin pencari.');
}

bangun().catch(function (err) {
  console.error('Build gagal:', err.message);
  process.exit(1);
});
