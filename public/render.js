/**
 * Perakit HTML katalog, dipakai dua tempat sekaligus.
 *
 * `build.js` memanggilnya di Node untuk menuliskan halaman jadi sebelum
 * di-deploy; browser memanggilnya kalau ada bagian yang perlu digambar ulang.
 * Satu berkas untuk keduanya supaya halaman yang dibaca Google tidak mungkin
 * berbeda dari halaman yang dilihat pembeli -- itu jenis selisih yang tidak
 * pernah ketahuan sampai ada yang mengeluh.
 *
 * Isinya fungsi murni: data masuk, teks HTML keluar. Tidak menyentuh DOM, tidak
 * memanggil jaringan, tidak membaca jam.
 */

(function (akar) {
  'use strict';

  const MARKETPLACE = 'https://tk.tokopedia.com/ZSVF3GmUp/';

  // Toko resmi di marketplace, untuk pembeli yang lebih suka belanja di sana
  // (pemilik, 2026-12-17: "jangan hanya TikTok Shop"). Tautannya tanpa
  // parameter pelacak. TikTok Shop memakai tautan bagikan dari Seller Center
  // Tokopedia & TikTok Shop -- sejak keduanya bergabung, tautan itu membuka
  // halaman toko yang sama dengan Tokopedia.
  const MARKETPLACES = [
    { nama: 'Shopee', url: 'https://shopee.co.id/gemeos.coffee' },
    { nama: 'Tokopedia', url: 'https://www.tokopedia.com/gemeoscoffee' },
    { nama: 'Lazada', url: 'https://www.lazada.co.id/shop/gemeos-coffee/' },
    { nama: 'TikTok Shop', url: MARKETPLACE }
  ];

  function tombolMarketplace(kelas) {
    return MARKETPLACES.map(function (m) {
      return '<a class="' + kelas + '" href="' + esc(m.url) + '" target="_blank" rel="noopener">' +
        esc(m.nama) + '</a>';
    }).join('');
  }

  function esc(s) {
    return (s === null || s === undefined ? '' : String(s))
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Rp tanpa Intl: hasilnya harus sama persis di Node dan di browser, dan Intl
  // di dua tempat itu bisa memberi spasi yang berbeda.
  function rp(n) {
    const bulat = Math.round(Number(n) || 0);
    return 'Rp' + String(bulat).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  // -------------------------------------------------------------------------
  // Ikon
  // -------------------------------------------------------------------------
  //
  // Digambar sendiri di sini, bukan diambil dari pustaka ikon: yang dipakai cuma
  // belasan, dan bentuk biji, dripper, dan kantong kopinya tidak ada di pustaka
  // mana pun. `isi` berarti bentuk penuh; `celah` di dalamnya adalah bagian yang
  // berlubang dan mengikuti warna alasnya. Selebihnya garis.
  const IKON = {
    biji:     { isi: 1, d: '<path d="M17.7 3.8c-3.5-2-8.2.2-10.9 4.1-2.7 4-3 8.9.3 11.4 3.4 2.3 8.4.4 11.1-3.7 2.6-3.9 2.6-9.6-.5-11.8Z"/><path class="celah" d="M16.8 4.4c-.6 3.4-2.1 4.8-4.6 6.7s-3.9 3.9-4.5 7.7"/>' },
    duabiji:  { isi: 1, d: '<path d="M10.4 4.2C7.9 3 4.9 4.7 3.6 7.5c-1.3 2.9-.9 6 1.4 7.3 2.4 1.2 5.6-.4 6.9-3.4 1.3-2.8.9-6-1.5-7.2Z"/><path class="celah" d="M9.8 4.7c-.2 2.3-1.1 3.3-2.6 4.7-1.4 1.3-2 2.7-2 5"/><path d="M19.6 10.6c-2.2-1.5-5.3-.3-7 2.3-1.8 2.6-1.9 5.8.2 7.3 2.2 1.5 5.6.4 7.3-2.3 1.7-2.5 1.7-5.8-.5-7.3Z"/><path class="celah" d="M19 11c-.5 2.2-1.5 3.1-3.2 4.2-1.6 1.1-2.4 2.4-2.7 4.7"/>' },
    dripper:  { isi: 1, d: '<path d="M4 4h13.6c2 0 3.4 1.2 3.4 3s-1.4 3.2-3.3 3.2h-.6L14.9 14H9.1L5.6 6.2H4Z"/><path class="celah" d="M17.6 8.4c.9 0 1.5-.5 1.5-1.3 0-.7-.5-1.1-1.3-1.1"/><path d="M6.6 15.4h10.8v2.1H6.6ZM8.4 18.8h7.2v1.7H8.4Z"/>' },
    ceri:     { isi: 1, d: '<circle cx="8" cy="16" r="4.4"/><circle cx="16.4" cy="16.8" r="4"/><path class="garis" d="M8.3 11.8c.6-3.6 2.6-6.2 6-7.7M16.2 12.8c.1-3.3-.5-6.1-1.9-8.7"/><path d="M14.4 4.1c2-1.6 4.4-1.6 6.1.1-1.6 1.9-4.1 2.1-6.1-.1Z"/>' },
    kantong:  { isi: 1, d: '<path d="M7 2.8h10l1.2 3.3L17 7.6V20a1.2 1.2 0 0 1-1.2 1.2H8.2A1.2 1.2 0 0 1 7 20V7.6L5.8 6.1Z"/><path class="lubang" d="M12 10.3c1.9 0 3 1.7 3 3.6s-1.1 3.6-3 3.6-3-1.7-3-3.6 1.1-3.6 3-3.6Z"/>' },
    cangkir:  { isi: 1, d: '<path d="M4 9h13v5.4A4.6 4.6 0 0 1 12.4 19H8.6A4.6 4.6 0 0 1 4 14.4Z"/><path class="garis" d="M17 10.6h1.3a2.3 2.3 0 0 1 0 4.6H17M8.2 3.6c-.8 1 .8 1.8 0 2.9M12.2 3.6c-.8 1 .8 1.8 0 2.9M5.5 21.2h10"/>' },
    toko:     { isi: 1, d: '<path d="M4.4 3.8h15.2l1.6 4.8a2.7 2.7 0 0 1-4.7 1.8 2.9 2.9 0 0 1-4.5 0 2.9 2.9 0 0 1-4.5 0 2.7 2.7 0 0 1-4.7-1.8Z"/><path d="M4.8 12.9V19a1.4 1.4 0 0 0 1.4 1.4h3.3v-4.6h5v4.6h3.3a1.4 1.4 0 0 0 1.4-1.4v-6.1a4.6 4.6 0 0 1-3-.6 4.9 4.9 0 0 1-4.2.9 4.9 4.9 0 0 1-4.2-.9 4.6 4.6 0 0 1-3 .6Z"/>' },
    label:    { isi: 1, d: '<path d="M3.4 4.6v6L13 20.2a1.6 1.6 0 0 0 2.2 0l5-5a1.6 1.6 0 0 0 0-2.2L10.6 3.4h-6a1.2 1.2 0 0 0-1.2 1.2Z"/><circle class="lubang" cx="8" cy="8" r="1.7"/>' },
    giling:   { isi: 1, d: '<path d="M6 8.4h12l-1.5 3.8h-9Z"/><path d="M6.4 13.4h11.2v5.8a1.3 1.3 0 0 1-1.3 1.3H7.7a1.3 1.3 0 0 1-1.3-1.3Z"/><path class="garis" d="M12 8.2V4.6h5.6"/><circle cx="18.8" cy="4.6" r="1.7"/><path class="celah" d="M10.4 17h3.2"/>' },
    bintang:  { isi: 1, d: '<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8Z"/>' },

    truk:     { d: '<path d="M2.8 6h11v10.4H8.9M5.1 16.4H2.8V6M13.8 9.4h4l3.4 3.6v3.4h-1.4M16 16.4h-2.2"/><circle cx="7" cy="17.2" r="1.9"/><circle cx="17.9" cy="17.2" r="1.9"/>' },
    perisai:  { d: '<path d="M12 3 5 5.6v5.6c0 4.4 2.9 7.8 7 9.6 4.1-1.8 7-5.2 7-9.6V5.6Z"/><path d="m9 11.8 2.2 2.2L15.2 10"/>' },
    lencana:  { d: '<path d="m12 2.9 2.3 1.7 2.8-.1.9 2.7 2.3 1.7-.9 2.7.9 2.7-2.3 1.7-.9 2.7-2.8-.1L12 20.3l-2.3-1.7-2.8.1-.9-2.7-2.3-1.7.9-2.7-.9-2.7L6 7.2l.9-2.7 2.8.1Z"/><path d="m9 11.7 2.1 2.1 3.9-4"/>' },
    seduh:    { d: '<path d="M4.5 10h12v4.6a4.4 4.4 0 0 1-4.4 4.4H8.9a4.4 4.4 0 0 1-4.4-4.4ZM16.5 11.3h1.3a2.2 2.2 0 0 1 0 4.4h-1.3M8.5 4c-.8 1 .8 1.9 0 3M12.5 4c-.8 1 .8 1.9 0 3"/>' },
    cari:     { d: '<circle cx="11" cy="11" r="6.6"/><path d="m16 16 4.6 4.6"/>' },
    mikrofon: { d: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/>' },
    troli:    { d: '<path d="M2.8 4h2.4l2.5 11.2h10l2.3-8H6.2"/><circle cx="9" cy="19.2" r="1.5"/><circle cx="16.7" cy="19.2" r="1.5"/>' },
    chat:     { d: '<path d="M4 5.5h16v11h-8.5L7 20.5v-4H4Z"/><path d="M8.2 9.6h7.6M8.2 12.6h4.8"/>' },
    rumah:    { d: '<path d="m3.5 11 8.5-7.2 8.5 7.2M6 9.4v10.1h12V9.4M10 19.5v-5.3h4v5.3"/>' },
    kisi:     { d: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4"/>' },
    kanan:    { d: '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>' },
    bawah:    { d: '<path d="m6 9 6 6 6-6"/>' },
    surat:    { d: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.8 7 8.2 6 8.2-6"/>' },
    gunung:   { d: '<path d="m2.8 19 6.4-11 4 6.6 2.2-3.2L21.2 19Z"/><circle cx="17" cy="6.4" r="1.9"/>' },
    kamera:   { d: '<rect x="4" y="4" width="16" height="16" rx="4.6"/><circle cx="12" cy="12" r="3.7"/><path d="M16.6 7.4h.01"/>' },
    kotak:    { d: '<path d="m12 3.2 8 4.3v9l-8 4.3-8-4.3v-9ZM4 7.5l8 4.3 8-4.3M12 11.8v9"/>' },
    dompet:   { d: '<rect x="3.5" y="6" width="17" height="13" rx="2.2"/><path d="M3.5 10h17M15.5 14.6h2"/>' },
    api:      { d: '<path d="M12 3c.6 3.4 5.5 5.6 5.5 10.6A5.5 5.5 0 0 1 12 19.5a5.5 5.5 0 0 1-5.5-5.9c0-2.3 1.3-3.7 2.3-5 .3 1.3.9 2 1.8 2.4C10.2 8.2 10.5 5.2 12 3Z"/>' },
    silang:   { d: '<path d="m6 6 12 12M18 6 6 18"/>' },
    pin:      { d: '<path d="M12 21s-6.8-5.8-6.8-11.1a6.8 6.8 0 0 1 13.6 0C18.8 15.2 12 21 12 21Z"/><circle cx="12" cy="9.8" r="2.4"/>' },
    kalender: { d: '<rect x="4" y="5.2" width="16" height="15" rx="2.2"/><path d="M4 9.8h16M8.4 3v4M15.6 3v4"/>' },
    foto:     { d: '<path d="M4 8h3.4l1.4-2.4h6.4L16.6 8H20v11.2H4Z"/><circle cx="12" cy="13.2" r="3.3"/>' },
    periksa:  { d: '<path d="M8.5 5H6a1.4 1.4 0 0 0-1.4 1.4v12.8A1.4 1.4 0 0 0 6 20.6h12a1.4 1.4 0 0 0 1.4-1.4V6.4A1.4 1.4 0 0 0 18 5h-2.5"/><rect x="8.5" y="3.4" width="7" height="3.4" rx="1"/><path d="m8.8 13.4 2.3 2.3 4.2-4.4"/>' },
    larang:   { d: '<circle cx="12" cy="12" r="8.4"/><path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6"/>' },
    peta:     { d: '<path d="m3.6 6.4 5.6-2.2 5.6 2.2 5.6-2.2v13.4l-5.6 2.2-5.6-2.2-5.6 2.2ZM9.2 4.2v13.4M14.8 6.4v13.4"/>' },
    tiktok:   { isi: 1, d: '<path d="M16.1 3h-3.2v12.3a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.5a5.9 5.9 0 1 0 5 5.8V9.1a7.1 7.1 0 0 0 4.1 1.3V7.2a4.1 4.1 0 0 1-4.1-4.2Z"/>' }
  };

  function ikon(nama, kelas) {
    const x = IKON[nama] || IKON.biji;
    return '<svg class="ikon' + (x.isi ? ' ikon-isi' : '') + (kelas ? ' ' + kelas : '') +
      '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + x.d + '</svg>';
  }

  // Ikon kategori dipilih dari slugnya. Slug tidak ikut berubah waktu nama
  // kategorinya diganti, jadi ikonnya juga tidak. Kategori baru yang belum
  // dikenal mendapat biji polos -- tidak ada yang perlu diatur di /admin.
  function ikonKategori(k) {
    const s = String(k.slug || '') + ' ' + String(k.nama || '').toLowerCase();
    if (/house|blend.*house/.test(s)) return 'duabiji';
    if (/commodity/.test(s)) return 'kantong';
    if (/special/.test(s)) return 'dripper';
    if (/robusta/.test(s)) return 'cangkir';
    if (/arabi/.test(s)) return 'ceri';
    return 'biji';
  }

  function slugKategori(nama) {
    return String(nama || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  // Warna biji untuk produk yang fotonya belum ada. Diambil dari namanya supaya
  // satu produk selalu mendapat warna yang sama -- bukan acak, yang akan
  // berganti tiap halaman dibuka dan membuat katalog terlihat gelisah.
  const WARNA = ['#8C5A2B', '#A8703A', '#5E3A22', '#7A4E2E', '#4A2E1C', '#6B462C', '#93683F', '#B0873F'];
  function warnaBiji(teks) {
    let n = 0;
    for (let i = 0; i < teks.length; i++) n = (n + teks.charCodeAt(i)) % WARNA.length;
    return WARNA[n];
  }

  // Dua bentuk foto hidup berdampingan. Yang diunggah sejak ada beberapa ukuran
  // menyimpan nama dasar plus daftar lebarnya; yang lama menyimpan satu nama
  // berkas apa adanya. Semua yang menyentuh foto lewat sini supaya bedanya
  // tidak menyebar.
  function lebarFoto(f) {
    const l = f.lebar_tersedia || [];
    return l.slice().sort(function (a, b) { return a - b; });
  }

  function urlFoto(basisFoto, f, lebarDiminta) {
    // Dipanggil juga dengan path mentah dari pemakaian lama.
    if (typeof f === 'string') return basisFoto + '/' + f;
    const l = lebarFoto(f);
    if (!l.length) return basisFoto + '/' + f.path;
    const pas = l.find(function (w) { return w >= (lebarDiminta || 0); }) || l[l.length - 1];
    return basisFoto + '/' + f.path + '-' + pas + '.webp';
  }

  // srcset menyerahkan pilihan ukuran ke browser, yang tahu lebar layar dan
  // kerapatan pikselnya -- hal yang tidak bisa diketahui saat halaman dibangun.
  function srcsetFoto(basisFoto, f) {
    const l = lebarFoto(f);
    if (l.length < 2) return '';
    return l.map(function (w) {
      return basisFoto + '/' + f.path + '-' + w + '.webp ' + w + 'w';
    }).join(', ');
  }

  function varianDari(data, produkId) {
    return data.varian.filter(function (v) { return v.produk_id === produkId; });
  }

  function fotoDari(data, produkId) {
    return data.foto.filter(function (f) { return f.produk_id === produkId; });
  }

  function varianHabis(v) { return v.stok !== null && v.stok !== undefined && v.stok <= 0; }

  function produkHabis(data, p) {
    const v = varianDari(data, p.id);
    return v.length > 0 && v.every(varianHabis);
  }

  function hargaTerendah(data, p) {
    return varianDari(data, p.id).reduce(function (m, v) { return Math.min(m, Number(v.harga)); }, Infinity);
  }

  // `sizes` memberi tahu browser seberapa lebar gambar ini akan tampil, supaya
  // ia memilih berkas yang benar sebelum tata letaknya selesai dihitung.
  function gambarProduk(data, p, lebar, sizes, segera) {
    const f = fotoDari(data, p.id)[0];
    if (!f) return '<div class="biji" style="--tone:' + warnaBiji(p.nama) + '"></div>';

    const set = srcsetFoto(data.basisFoto, f);
    return '<img src="' + esc(urlFoto(data.basisFoto, f, lebar)) + '"' +
           (set ? ' srcset="' + esc(set) + '"' : '') +
           (set && sizes ? ' sizes="' + esc(sizes) + '"' : '') +
           ' alt="' + esc(f.alt || p.nama) + '"' +
           ' width="' + lebar + '" height="' + lebar + '"' +
           // Foto utama halaman produk ada di layar pertama, jadi dimuat segera
           // dan didahulukan. Yang malas hanya foto yang memang di bawah lipatan.
           (segera ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">';
  }

  // Kalimat ringkas untuk meta description dan kartu berbagi. Dipakai apa adanya
  // kalau pemilik sudah menulisnya; kalau belum, disusun dari yang memang
  // diketahui -- bukan dikarang.
  function ringkasan(data, p) {
    if (p.ringkas) return p.ringkas;
    const bagian = [p.nama];
    if (p.origin) bagian.push('dari ' + p.origin);
    const v = varianDari(data, p.id);
    if (v.length) bagian.push('tersedia ' + v.map(function (x) { return x.label_ukuran; }).join(', '));
    if (v.length) bagian.push('mulai ' + rp(hargaTerendah(data, p)));
    return bagian.join(', ') + '.';
  }

  // -------------------------------------------------------------------------
  // Potongan yang dipakai berulang
  // -------------------------------------------------------------------------

  // Semua kata yang boleh mencocokkan sebuah kartu saat dicari, disatukan ke
  // satu atribut dan sudah dikecilkan hurufnya. Pencocokannya terjadi di
  // peramban dan katalognya kecil, jadi tidak ada indeks, tidak ada permintaan
  // ke server, dan hasilnya muncul selagi diketik.
  //
  // Ukuran ikut dimasukkan meski tidak tertulis di kartu: "1 kg" adalah salah
  // satu hal yang paling sering diketik orang, dan kartunya harus tetap ketemu.
  // Labelnya campur, "200 g" dan "200g", jadi dua-duanya ikut ditulis bersama
  // bentuk panjangnya: yang mengetik "200gram" pun menemukan semuanya.
  function ukuranCari(label) {
    const m = String(label || '').toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(kg|g)\b/);
    if (!m) return label;
    return [label, m[1], m[2], m[1] + m[2], m[1] + (m[2] === 'kg' ? 'kilo' : 'gram'), m[2] === 'g' ? m[1] + 'gr' : '']
      .filter(Boolean).join(' ');
  }

  function kataCari(data, p) {
    const bagian = [p.nama, p.origin, p.proses, p.roast, p.varietas, p.catatan_rasa, p.ringkas];
    kategoriProduk(data, p.id).forEach(function (k) { bagian.push(k.nama); });
    varianDari(data, p.id).forEach(function (v) { bagian.push(ukuranCari(v.label_ukuran)); });
    return bagian.filter(Boolean).join(' ').toLowerCase();
  }

  // Kartu putih: foto persegi, nama dua baris, harga. Ukuran tidak disebut --
  // daftar berat cuma berguna waktu orang sudah memilih kopinya, dan itu
  // terjadi di halaman produk.
  //
  // data-kategori dan data-harga dibaca saringan di etalase.js. Harganya semua
  // ukuran, bukan cuma yang termurah: orang yang menyaring "di atas Rp100.000"
  // sedang mencari kemasan besar, dan itu ada di produk yang sama.
  function kartu(data, p) {
    const varian = varianDari(data, p.id);
    const diskon = tandaDiskon(varian);
    const habis = produkHabis(data, p);
    const harga = varian.map(function (v) { return Math.round(Number(v.harga)); });
    // Harga lama hanya milik ukuran yang harganya tertulis di kartu. Coretan
    // ukuran lain di sebelahnya membuat potongannya terlihat jauh lebih besar.
    const coret = coretSah(varian.find(function (v) { return Number(v.harga) === hargaTerendah(data, p); }));

    return '' +
      '<a class="kartu" href="/produk/' + esc(p.slug) + '/" data-cari="' + esc(kataCari(data, p)) +
        '" data-kategori="' + esc(kategoriProduk(data, p.id).map(function (k) { return k.slug; }).join(' ')) +
        '" data-harga="' + harga.join(' ') + '" data-id="' + p.id + '">' +
        '<div class="foto">' +
          (habis ? '<span class="tanda habis">Habis</span>' : '') +
          gambarProduk(data, p, 400, '(max-width: 760px) 46vw, (max-width: 1100px) 30vw, 300px') +
        '</div>' +
        '<div class="isi">' +
          '<h3>' + esc(p.nama) + '</h3>' +
          (harga.length
            ? '<p class="harga">' + (Math.min.apply(null, harga) !== Math.max.apply(null, harga) ? '<small>mulai</small> ' : '') +
              '<b>' + rp(hargaTerendah(data, p)) + '</b></p>'
            : '') +
          // Di bawah harga, bukan di atas foto: foto produknya memuat nama
          // kopinya di sudut yang biasa dipakai untuk tanda diskon.
          (diskon && !habis
            ? '<p class="potongan"><span class="tanda sale">' + diskon + '</span>' + (coret ? '<s>' + rp(coret) + '</s>' : '') + '</p>'
            : '') +
        '</div>' +
      '</a>';
  }

  // Kategori datang dari tabelnya sendiri, bukan disimpulkan dari produk. Itu
  // yang membuat urutannya bisa ditentukan pemilik -- chip paling kiri paling
  // sering diklik -- dan membuat satu produk bisa berada di beberapa kategori.
  //
  // Kategori tanpa produk tidak digambar. Bukan karena salah, tapi karena chip
  // yang mengantar ke halaman kosong terasa seperti toko yang kehabisan barang.
  function kategoriDaftar(data) {
    return (data.kategori || []).filter(function (k) {
      return produkKategori(data, k.id).length > 0;
    });
  }

  // Produk di satu kategori, urutannya mengikuti urutan produk -- bukan urutan
  // baris penghubung, yang tidak berarti apa-apa bagi pembeli.
  function produkKategori(data, kategoriId) {
    const pasangan = (data.produkKategori || []).filter(function (x) {
      return x.kategori_id === kategoriId;
    }).map(function (x) { return x.produk_id; });
    return data.produk.filter(function (p) { return pasangan.indexOf(p.id) !== -1; });
  }

  // Kategori yang memuat satu produk. Yang pertama dipakai sebagai remah dan
  // label di halaman produk: harus ada satu yang mewakili, dan urutan yang
  // ditentukan pemilik adalah satu-satunya urutan yang bermakna di sini.
  function kategoriProduk(data, produkId) {
    const punya = (data.produkKategori || []).filter(function (x) {
      return x.produk_id === produkId;
    }).map(function (x) { return x.kategori_id; });
    return (data.kategori || []).filter(function (k) { return punya.indexOf(k.id) !== -1; });
  }

  // Rentang harga di panel saringan. Batasnya mengikuti harga yang memang ada:
  // kemasan kecil di bawah lima puluh ribu, kemasan sedang, dan kiloan.
  const RENTANG_HARGA = [
    { teks: 'Di bawah Rp50.000', min: 0, maks: 49999 },
    { teks: 'Rp50.000–Rp100.000', min: 50000, maks: 100000 },
    { teks: 'Di atas Rp100.000', min: 100001, maks: null }
  ];

  function dalamRentang(data, p, r) {
    return varianDari(data, p.id).some(function (v) {
      const h = Number(v.harga);
      return h >= r.min && (r.maks === null || h <= r.maks);
    });
  }

  // Panel saringan di kiri katalog. Kategorinya tautan ke halaman tersendiri,
  // bukan kotak centang sungguhan: tiap kategori jadi alamat yang bisa
  // dibagikan, diindeks, dan dibuka tanpa JavaScript. Rentang harga sebaliknya
  // disaring di peramban -- "di bawah lima puluh ribu" bukan halaman yang
  // pernah dicari orang lewat Google.
  function saringan(data, aktif, daftar) {
    return '<aside class="sar">' +
      '<details class="sar-grup" open><summary>Rentang Harga' + ikon('bawah') + '</summary><div class="sar-harga">' +
        RENTANG_HARGA.map(function (r) {
          const n = daftar.filter(function (p) { return dalamRentang(data, p, r); }).length;
          return '<label class="sar-pilih"><input type="radio" name="harga" data-min="' + r.min + '" data-maks="' +
            (r.maks === null ? '' : r.maks) + '"' + (n ? '' : ' disabled') + '><span>' + r.teks + '</span><small>(' + n + ')</small></label>';
        }).join('') +
      '</div></details>' +
      '<details class="sar-grup" open><summary>Kategori' + ikon('bawah') + '</summary><nav class="sar-kategori" aria-label="Kategori">' +
        kategoriDaftar(data).map(function (k) {
          const n = produkKategori(data, k.id).length;
          return '<a href="/kategori/' + esc(k.slug) + '/"' + (aktif && aktif.id === k.id ? ' aria-current="page"' : '') + '>' +
            '<span class="sar-kotak"></span><span>' + esc(k.nama) + '</span><small>(' + n + ')</small></a>';
        }).join('') +
      '</nav></details>' +
      '<a class="sar-ulang" href="/shop/">Atur Ulang</a>' +
    '</aside>';
  }

  // -------------------------------------------------------------------------
  // Halaman
  // -------------------------------------------------------------------------

  // -------------------------------------------------------------------------
  // Isi yang ditulis pemilik
  // -------------------------------------------------------------------------
  //
  // Halaman depan dan halaman "Tentang Kami" isinya fakta tentang usahanya --
  // ceritanya, alamatnya, kata pembelinya -- bukan tentang programnya. Semuanya
  // datang dari `web_seksi`, dan bagian yang belum diisi tidak digambar sama
  // sekali. Kotak berisi judul tanpa isi lebih buruk daripada halaman yang lebih
  // pendek: yang pertama terlihat rusak, yang kedua hanya terlihat ringkas.

  // Baris yang disembunyikan pemilik (aktif = false) dibuang di sini, sekali,
  // begitu data dimuat -- bukan diserahkan ke izin database. Dulu kunci publik
  // memang cuma melihat baris aktif, tapi sejak dashboard v2 dibuka tanpa
  // login (kebijakan akses_tanpa_login) kunci yang sama melihat semuanya, dan
  // testimoni yang sudah disembunyikan tetap tayang setelah diterbitkan
  // (2026-12-17). Baris tanpa kolom aktif dianggap tampil.
  function saringAktif(data) {
    const nyala = function (x) { return !!x && x.aktif !== false; };
    const produk = (data.produk || []).filter(nyala);
    const ada = function (id) { return produk.some(function (p) { return p.id === id; }); };
    return Object.assign({}, data, {
      produk: produk,
      varian: (data.varian || []).filter(function (v) { return nyala(v) && ada(v.produk_id); }),
      foto: (data.foto || []).filter(function (f) { return f.produk_id === undefined || ada(f.produk_id); }),
      seksi: (data.seksi || []).filter(nyala),
      kategori: (data.kategori || []).filter(nyala),
      produkKategori: (data.produkKategori || []).filter(function (x) { return ada(x.produk_id); })
    });
  }

  function seksiDari(data, halaman, blok) {
    return (data.seksi || [])
      .filter(function (s) { return s.halaman === halaman && s.blok === blok; })
      .sort(function (a, b) { return a.urutan - b.urutan; });
  }

  // FAQ dari web_seksi (halaman 'faq', blok 'tanya'): judul = pertanyaan,
  // teks = jawaban, subjudul = kelompoknya. Disunting pemilik di /admin sejak
  // 2026-12-21; sebelumnya tertulis di konten.js dan tiap jawaban yang
  // berubah harus lewat kode. Baris tanpa pertanyaan atau tanpa jawaban
  // dilewati -- itu baris yang baru dibuat dan belum selesai diisi.
  function idJudul(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  // Jawaban soal ongkir ditambah kalimat gratis ongkir selama promonya berjalan.
  // Pemilik mengatur promonya di satu tempat; tanpa ini FAQ-nya tetap bilang
  // ongkir selalu dihitung.
  function tanyaFaq(data) {
    const gratis = kalimatGratisOngkir(data);
    return seksiDari(data, 'faq', 'tanya').filter(function (s) { return s.judul && s.teks; }).map(function (s) {
      return gratis && /ongkir|ongkos kirim/i.test(s.judul) && !/gratis ongkir/i.test(s.teks)
        ? Object.assign({}, s, { teks: String(s.teks).trim() + ' ' + gratis })
        : s;
    });
  }

  function faq(data, waDasar) {
    let kelompok = null;
    const isi = tanyaFaq(data).map(function (s) {
      const k = (s.subjudul || '').trim();
      const kepala = k && k !== kelompok ? '<h2 id="' + idJudul(k) + '">' + esc(k) + '</h2>' : '';
      kelompok = k;
      return kepala + '<details class="tanya"><summary>' + esc(s.judul) + '</summary>' +
        '<p>' + esc(s.teks) + '</p></details>';
    }).join('');

    return '<div class="wrap">' + remah([['Beranda', '/'], ['FAQ']]) + '<article class="tulisan-halaman">' +
      '<h1>Pertanyaan yang Sering Ditanyakan</h1>' +
      (isi || '<p>Daftar pertanyaan sedang kami susun. Sementara itu, tanyakan langsung lewat WhatsApp.</p>') +
      '<h2 id="masih-ada-pertanyaan">Masih ada pertanyaan?</h2>' +
      '<p><a class="tombol amber" href="' + esc(waDasar || '/kontak/') + '"' +
        (waDasar ? ' target="_blank" rel="noopener"' : '') + '>Tanya lewat WhatsApp</a></p>' +
    '</article></div>';
  }

  // Data terstruktur FAQPage, supaya pertanyaannya bisa tampil langsung di
  // hasil pencarian begitu situs boleh diindeks. Null kalau FAQ masih kosong.
  function faqJsonld(data) {
    const rows = tanyaFaq(data);
    if (!rows.length) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: rows.map(function (s) {
        return { '@type': 'Question', name: s.judul, acceptedAnswer: { '@type': 'Answer', text: s.teks } };
      })
    };
  }

  function seksiSatu(data, halaman, blok) {
    return seksiDari(data, halaman, blok)[0] || null;
  }

  // `web_seksi` menyimpan fotonya di kolomnya sendiri, `web_foto` di barisnya
  // sendiri. Dijadikan bentuk yang sama di sini supaya `urlFoto` dan
  // `srcsetFoto` tidak perlu tahu bedanya.
  function fotoSeksi(s) {
    return s && s.foto_path ? { path: s.foto_path, lebar_tersedia: s.foto_lebar || [] } : null;
  }

  function gambarSeksi(data, s, lebar, sizes, alt, segera) {
    const f = fotoSeksi(s);
    if (!f) return '';
    const set = srcsetFoto(data.basisFoto, f);
    return '<img src="' + esc(urlFoto(data.basisFoto, f, lebar)) + '"' +
      (set ? ' srcset="' + esc(set) + '"' : '') +
      (set && sizes ? ' sizes="' + esc(sizes) + '"' : '') +
      ' alt="' + esc(alt || '') + '"' + (segera ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">';
  }

  // Sebuah blok dianggap kosong kalau tidak ada satu pun kolom yang akan
  // terlihat. Tombol tidak dihitung: tombol tanpa teks di sekitarnya bukan
  // bagian halaman, cuma tombol yang menggantung.
  function seksiTerisi(s) {
    return !!(s && (s.judul || s.subjudul || s.teks || s.foto_path));
  }

  function tautanSeksi(url, label, kelas) {
    if (!url || !label) return '';
    return '<a class="tombol ' + (kelas || '') + '" href="' + esc(url) + '"' +
      (/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : '') +
      '>' + esc(label) + '</a>';
  }

  function tombolSeksi(s, kelas) {
    return s ? tautanSeksi(s.tombol_url, s.tombol_label, kelas) : '';
  }

  function tombolSeksi2(s, kelas) {
    return s ? tautanSeksi(s.tombol2_url, s.tombol2_label, kelas) : '';
  }

  // Paragraf dipisah baris kosong, sama seperti deskripsi produk. Satu Enter
  // dipakai orang untuk merapikan tulisannya sendiri, bukan untuk memulai
  // paragraf baru.
  function paragraf(teks) {
    return String(teks || '').split(/\n{2,}/).map(function (par) {
      const bersih = par.trim();
      return bersih ? '<p>' + esc(bersih) + '</p>' : '';
    }).join('');
  }

  // -------------------------------------------------------------------------
  // Halaman
  // -------------------------------------------------------------------------

  function kosongTotal() {
    return '<div class="wrap"><div class="kosong">' +
      '<span class="plat">Katalog</span>' +
      '<h1>Etalasenya sedang disiapkan</h1>' +
      '<p>Belum ada produk yang ditampilkan di sini. Kopinya tetap bisa dibeli lewat toko resmi kami.</p>' +
      '<div class="marketplace-tombol">' + tombolMarketplace('tombol') + '</div>' +
      '</div></div>';
  }

  function remah(jalur) {
    return '<nav class="remah" aria-label="Letak halaman">' + jalur.map(function (x) {
      return x[1] ? '<a href="' + esc(x[1]) + '">' + esc(x[0]) + '</a>' : '<span aria-current="page">' + esc(x[0]) + '</span>';
    }).join('<i aria-hidden="true">›</i>') + '</nav>';
  }

  // Katalog lengkap, juga dipakai tiap halaman kategori.
  //
  // Urutan dan rentang harga dikerjakan etalase.js atas kartu yang sudah ada di
  // halaman. Barisan tombolnya dikirim hidden dan dinyalakan JavaScript: tombol
  // urut yang tidak mengurutkan lebih buruk daripada tidak ada tombol.
  function shop(data, kategoriAktif) {
    if (data.produk.length === 0) return kosongTotal();

    const daftar = kategoriAktif ? produkKategori(data, kategoriAktif.id) : data.produk;

    return '<div class="wrap katalog">' +
      remah([['Beranda', '/']].concat(kategoriAktif ? [['Katalog', '/shop/'], [kategoriAktif.nama]] : [['Katalog']])) +
      '<header class="kat-kepala"><span class="kecil-aksen">' + (kategoriAktif ? 'Kategori' : 'Katalog') + '</span>' +
        '<h1>' + esc(kategoriAktif ? kategoriAktif.nama : 'Semua Produk') + '</h1></header>' +
      '<div class="kat-badan">' +
        saringan(data, kategoriAktif, daftar) +
        '<section class="kat-hasil" id="katalog">' +
          '<div class="kat-atas"><p id="cari-hitung"><b>' + daftar.length + '</b> produk ditemukan</p>' +
            '<div class="urut" id="urut" hidden><span>Urutkan</span>' +
              '<button type="button" data-urut="terkait" aria-pressed="true">Terkait</button>' +
              '<button type="button" data-urut="baru" aria-pressed="false">Terbaru</button>' +
              '<button type="button" data-urut="harga" aria-pressed="false">Harga <span class="urut-arah" aria-hidden="true">↕</span></button>' +
            '</div></div>' +
          (kategoriAktif
            ? '<p class="sar-aktif"><a class="sar-chip" href="/shop/" aria-label="Hapus saringan ' + esc(kategoriAktif.nama) + '">' +
                esc(kategoriAktif.nama) + ikon('silang') + '</a><a class="sar-hapus" href="/shop/">Hapus semua</a></p>'
            : '') +
          '<p class="cari-kosong" id="cari-kosong" hidden>Tidak ada kopi yang cocok. Coba kata lain atau hapus saringannya.</p>' +
          '<div class="grid" id="grid-katalog">' +
            (daftar.length ? daftar.map(function (p) { return kartu(data, p); }).join('')
                           : '<p class="kabut">Belum ada produk di kategori ini.</p>') +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  }

  // -------------------------------------------------------------------------
  // Halaman depan
  // -------------------------------------------------------------------------
  //
  // Susunannya ala marketplace sejak 30 Desember 2026: spanduk, kategori,
  // seluruh produk, jenis kopi, alasan, artikel, cerita. Produknya di atas
  // sejak 31 Desember 2026, waktu pemilik meminta halamannya tidak lagi serupa
  // dengan toko yang dulu jadi acuannya. Tulisan, foto, dan angkanya datang dari
  // data -- angka yang tidak ada di data tidak ditulis.

  function panah(arah, label) {
    return '<button class="geser-panah ' + arah + '" type="button" aria-label="' + esc(label) + '" hidden>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      (arah === 'kiri' ? 'M14.5 6 8.5 12l6 6' : 'M9.5 6l6 6-6 6') + '" fill="none" stroke="currentColor" ' +
      'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  }

  // Barisan yang digeser mendatar. Panahnya tambahan, bukan satu-satunya jalan:
  // barisannya digulir dengan jari di ponsel, dengan roda atau papan ketik di
  // layar besar, dan tetap bisa digulir kalau JavaScript gagal dimuat. Panah
  // dikirim hidden dan baru dinyalakan kalau barisannya memang lebih lebar.
  function geser(kelas, label, isi) {
    return '<div class="geser ' + kelas + '">' + panah('kiri', label + ', sebelumnya') +
      '<div class="geser-rel" tabindex="0" role="group" aria-label="' + esc(label) + '">' + isi + '</div>' +
      panah('kanan', label + ', berikutnya') + '</div>';
  }

  // Barisan spanduk paling atas. Slide pertamanya hero: foto dan tulisan yang
  // disunting pemilik di /admin, sekaligus h1 halaman ini -- spanduk lainnya
  // cuma gambar, dan halaman tanpa h1 tidak memberi tahu mesin pencari apa pun.
  //
  // Dulu hero berupa video 8,7 MB yang diunduh tiap kali halaman depan dibuka.
  // Berkasnya masih ada di penyimpanan, hanya tidak lagi dipasang.
  //
  // Dua blok spanduk dari /admin ("Spanduk utama" dan "Spanduk tambahan")
  // digabung ke barisan ini. Yang tanpa foto dilewati: spanduk adalah
  // gambarnya. Judulnya bukan tulisan yang tampak melainkan keterangan gambar.
  function spandukUtama(data) {
    const s = seksiSatu(data, 'home', 'hero');
    const baris = seksiDari(data, 'home', 'spanduk').concat(seksiDari(data, 'home', 'spanduk-geser'))
      .filter(function (x) { return x.foto_path; });
    const UKUR = '(max-width: 760px) 94vw, 1231px';
    const foto = gambarSeksi(data, s, 800, UKUR, '', true);

    const hero = '<div class="slide slide-hero">' + foto +
      '<div class="slide-teks">' +
        '<span>' + esc((s && s.subjudul) || 'Roastery') + '</span>' +
        '<h1>' + esc((s && s.judul) || 'Kopi dari lereng Gunung Puntang') + '</h1>' +
        (s && s.teks ? '<p>' + esc(s.teks) + '</p>' : '') +
        (tombolSeksi(s, 'amber') || '<a class="tombol amber" href="/shop/">Lihat katalog</a>') +
      '</div></div>';

    return '<section class="spanduk-utama"><div class="wrap">' +
      geser('spanduk-geser', 'Spanduk', hero + baris.map(function (x, i) {
        const gambar = gambarSeksi(data, x, 800, UKUR, x.judul, i === 0);
        return x.tombol_url
          ? '<a class="slide" href="' + esc(x.tombol_url) + '"' +
              (/^https?:/.test(x.tombol_url) ? ' target="_blank" rel="noopener"' : '') + '>' + gambar + '</a>'
          : '<div class="slide">' + gambar + '</div>';
      }).join('')) +
    '</div></section>';
  }

  // Kotak spanduk di layar lebar 2,6 banding 1 (lihat .slide di etalase.css).
  // Gambar 2 banding 1 dipotong atas-bawahnya, seperti yang diminta pemilik.
  // Yang jauh lebih lebar akan kehilangan huruf di kiri-kanan, dan yang hampir
  // persegi kehilangan separuh isinya, jadi keduanya ditampilkan utuh.
  function spandukUtuh(lebar, tinggi) {
    if (!(lebar > 0 && tinggi > 0)) return false;
    const bentuk = lebar / tinggi;
    return bentuk > 2.75 || bentuk < 1.75;
  }

  // Posisi gulir spanduk berikutnya tiap kali jamnya berdetak (diminta pemilik
  // 24 Desember 2026). Dari yang terakhir kembali ke awal -- barisan yang macet
  // di ujung terlihat seperti rusak. Dibulatkan ke spanduk utuh, supaya barisan
  // yang baru dilepas jari tidak berhenti di antara dua gambar. null berarti
  // tidak ada yang bisa digeser.
  function posisiSpandukBerikut(kiri, lebarIsi, lebarTampak, langkah) {
    const ujung = Math.max(0, lebarIsi - lebarTampak);
    if (ujung <= 1 || !(langkah > 0)) return null;
    if (kiri >= ujung - 1) return 0;
    return Math.min((Math.round(kiri / langkah) + 1) * langkah, ujung);
  }

  const GAMBAR_SAPA = '<svg class="sapa-gambar" viewBox="0 0 84 84" aria-hidden="true">' +
    '<circle cx="42" cy="42" r="42" fill="#EFDDC4"/>' +
    '<path d="M31 17c-3 4 3 7 0 12M42 14c-3 4.5 3 8 0 13.5M53 17c-3 4 3 7 0 12" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M20 37h41v13c0 9.4-7.6 16-17 16h-7c-9.4 0-17-6.6-17-16Z" fill="#A76B2D"/>' +
    '<path d="M61 41h4.5a7 7 0 0 1 0 14H60" fill="none" stroke="#A76B2D" stroke-width="4.2"/>' +
    '<path d="M20 37h41v4.5H20Z" fill="#6A4014"/><path d="M16 70h50" stroke="#694013" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M44.5 46.5c-3.7-2-8 .3-9.7 4-1.6 3.7-.6 7.4 2.6 8.6 3.3 1.1 7.3-1.2 8.9-4.9 1.5-3.4 1.1-6.3-1.8-7.7Z" fill="#fff"/>' +
    '<path d="M44 47c-.4 3-1.7 4.2-3.5 5.9-1.7 1.6-2.5 3.2-2.6 6" fill="none" stroke="#A76B2D" stroke-width="1.7"/></svg>';

  // Produk yang mewakili satu kategori, untuk gambarnya.
  function fotoKategori(data, k) { return produkKategori(data, k.id)[0]; }

  // Foto yang dipasang pemilik di kategorinya; kalau tidak ada, foto produk `p`.
  function gambarKategori(data, k, p, sizes) {
    return gambarSeksi(data, k, 400, sizes, '') || gambarProduk(data, p, 400, sizes);
  }

  function kategoriBeranda(data) {
    const daftar = kategoriDaftar(data);
    if (!daftar.length) return '';

    const tautan = [['/shop/', 'biji', 'Semua Kopi']]
      .concat(daftar.map(function (k) { return ['/kategori/' + k.slug + '/', ikonKategori(k), k.nama]; }))
      .concat((data.artikel || []).filter(function (a) { return a.pintasan; }).map(function (a) {
        return ['/artikel/' + a.slug + '/', 'giling', a.pintasan];
      }))
      .concat([['/reseller/', 'label', 'Reseller'], ['/kontak/#marketplace', 'toko', 'Marketplace']]);

    return '<section class="ktg"><div class="wrap"><div class="ktg-kotak">' +
      '<div class="ktg-atas">' +
        '<div class="ktg-sapa">' + GAMBAR_SAPA + '<p><span>Hai,</span><b>Mau seduh apa hari ini?</b></p></div>' +
        geser('ktg-ikon', 'Pintasan', tautan.map(function (t) {
          return '<a href="' + esc(t[0]) + '"><span class="bulat">' + ikon(t[1]) + '</span>' + esc(t[2]) + '</a>';
        }).join('')) +
      '</div>' +
      '<div class="ktg-bawah"><h2>Kategori Pilihan</h2><div class="ktg-chip">' +
        daftar.map(function (k) {
          return '<a href="/kategori/' + esc(k.slug) + '/">' + gambarKategori(data, k, fotoKategori(data, k), '64px') +
            '<span>' + esc(k.nama) + '</span></a>';
        }).join('') +
      '</div></div>' +
    '</div></div></section>';
  }

  // Empat kartu kategori. Satu produk boleh berada di beberapa kategori, jadi
  // empat kategori pertama bisa berakhir dengan dua foto yang sama
  // bersebelahan. Yang fotonya belum terpakai didahulukan; sisanya mengisi
  // tempat yang masih kosong menurut urutan pemilik.
  function kartuKategori(data) {
    const semua = kategoriDaftar(data).map(function (k) {
      return { kategori: k, isi: produkKategori(data, k.id), jumlah: produkKategori(data, k.id).length };
    });
    const pakai = [];
    const beda = [];
    const sama = [];
    semua.forEach(function (x) {
      if (x.kategori.foto_path) { x.produk = x.isi[0]; beda.push(x); return; }
      const p = x.isi.find(function (q) { return pakai.indexOf(q.id) === -1; });
      if (p) { pakai.push(p.id); x.produk = p; beda.push(x); } else { x.produk = x.isi[0]; sama.push(x); }
    });
    return beda.concat(sama).slice(0, 4);
  }

  function pilihanBeranda(data) {
    const pilih = kartuKategori(data);
    if (!pilih.length) return '';
    return '<section class="kb"><div class="wrap">' +
      '<h2>Temukan Kopi yang Pas</h2><p class="kabut">Pilih menurut jenisnya.</p>' +
      '<div class="kb-rel">' + pilih.map(function (x) {
        return '<a class="kb-kartu" href="/kategori/' + esc(x.kategori.slug) + '/"><div>' +
          '<small>' + x.jumlah + ' produk</small><h3>' + esc(x.kategori.nama) + '</h3>' +
          '<span class="lanjut">Lihat Produk' + ikon('kanan') + '</span></div>' +
          gambarKategori(data, x.kategori, x.produk, '130px') + '</a>';
      }).join('') + '</div></div></section>';
  }

  function produkSorot(data) {
    return data.produk.filter(function (p) { return p.sorot; })
      .concat(data.produk.filter(function (p) { return !p.sorot; }));
  }

  // Titik potong mendatar foto, dalam persen. Spanduk menaruh tulisannya di kiri
  // dan kopinya di kanan; dipotong di tengah, yang tersisa separuh dari keduanya.
  function posisi(n) { return n === undefined ? '' : ' style="--posisi:' + Number(n) + '%"'; }

  // Kenapa Gemeos. Butir bawaannya di konten.js -- semuanya mengulang janji yang
  // sudah tertulis di halaman Pengiriman, Retur, dan FAQ. Sesudahnya menyusul
  // alasan yang ditulis pemilik di /admin.
  //
  // Yang terbuka hanya satu. Tanpa JavaScript yang pertama tetap terbaca utuh.
  function kenapaBeranda(data) {
    const urut = produkSorot(data);
    const butir = (data.kenapa || []).concat(seksiDari(data, 'home', 'alasan').filter(seksiTerisi).map(function (s, i) {
      return { ikon: 'label', judul: s.judul || '', teks: s.teks || '', seksi: s, produk: urut[urut.length - 1 - (i % urut.length)],
        tombol: s.tombol_url && s.tombol_label ? { teks: s.tombol_label, ke: s.tombol_url } : null };
    }));
    if (!butir.length || !urut.length) return '';

    const fotoKenapa = seksiDari(data, 'home', 'kenapa');
    const panel = butir.map(function (b, i) {
      const p = b.produk || urut[i % urut.length];
      const k = b.kartu;
      // Foto produknya poster bertulisan; didekatkan ke kemasannya (kg-dekat)
      // supaya tulisannya tidak bertabrakan dengan label di sudut. Foto yang
      // dipasang pemilik untuk butir ini tampil apa adanya.
      // Empat butir bawaan bisa diberi foto sendiri di /admin, menurut urutannya.
      const milik = !b.seksi && fotoKenapa.find(function (x) { return x.urutan === i + 1 && x.foto_path; });
      const s = b.seksi || milik || (b.foto && seksiDari(data, b.foto[0], b.foto[1])[b.foto[2]]);
      const sendiri = gambarSeksi(data, s, 1600, '(max-width: 900px) 190vw, 1200px', '');
      return '<div class="kg-panel' + (i ? '' : ' aktif') + (sendiri ? '' : ' kg-dekat') + '"' + (milik ? '' : posisi(b.posisi)) + '>' +
        (sendiri || gambarProduk(data, p, 1600, '(max-width: 900px) 140vw, 960px')) +
        '<span class="kg-lencana">' + ikon(b.ikon) + esc(b.lencana || b.judul) + '</span>' +
        '<div class="kg-kartu">' +
          (k ? '<div class="kg-kepala"><b>' + esc(k.judul) + '</b>' +
              (k.cap ? '<span class="kg-cap">' + esc(k.cap) + '</span>' : k.kanan ? '<small>' + esc(k.kanan) + '</small>' : '') + '</div>' +
              (k.teks ? '<p>' + esc(k.teks) + '</p>' : '') +
              (k.langkah ? '<ol class="kg-langkah">' + k.langkah.map(function (l) {
                return '<li><span>' + ikon(l[0]) + '</span>' + esc(l[1]) + '</li>';
              }).join('') + '</ol>' : '') + '<hr>' : '') +
          '<a class="kg-produk" href="/produk/' + esc(p.slug) + '/">' + gambarProduk(data, p, 400, '56px') +
            '<span><small>' + esc((kategoriProduk(data, p.id)[0] || {}).nama || 'Gemeos Coffee') + '</small><b>' + esc(p.nama) + '</b></span>' +
            '<strong>' + rp(hargaTerendah(data, p)) + '</strong><i class="kg-beli">' + ikon('troli') + '<em>Pilih</em></i></a>' +
        '</div></div>';
    }).join('');

    const daftar = butir.map(function (b, i) {
      return '<div class="kg-butir' + (i ? '' : ' aktif') + '">' +
        '<button type="button" aria-expanded="' + (i === 0) + '" data-ke="' + i + '">' + ikon(b.ikon) +
          '<span><b>' + esc(b.judul) + '</b>' + (b.sub ? '<small>' + esc(b.sub) + '</small>' : '') + '</span></button>' +
        '<div class="kg-teks"><p>' + esc(b.teks) + '</p>' +
          (b.tombol ? '<div class="aksi">' + tautanSeksi(b.tombol.ke, b.tombol.teks, 'amber') +
            (b.tautan ? '<a class="lanjut hijau" href="' + esc(b.tautan.ke) + '">' + esc(b.tautan.teks) + ikon('kanan') + '</a>' : '') + '</div>' : '') +
        '</div></div>';
    }).join('');

    return '<section class="kg"><div class="wrap">' +
      '<header class="kg-atas"><div><span class="kecil-aksen">Kenapa Gemeos</span>' +
        '<h2>Disangrai per pesanan,<br><em>langsung dari roastery.</em></h2></div>' +
        '<a class="tombol amber" href="/shop/">Belanja Sekarang</a></header>' +
      '<div class="kg-chip">' + butir.map(function (b, i) {
        return '<button type="button" aria-pressed="' + (i === 0) + '" data-ke="' + i + '">' + ikon(b.ikon) + esc(b.judul) + '</button>';
      }).join('') + '</div>' +
      '<div class="kg-badan"><div class="kg-panggung">' + panel + '</div><div class="kg-daftar">' + daftar + '</div></div>' +
    '</div></section>';
  }

  // Seluruh produk. Yang disorot pemilik di /admin tampil lebih dulu. Chip
  // kategorinya tautan biasa yang dicegat etalase.js untuk menyaring di tempat.
  function semuaProduk(data) {
    if (!data.produk.length) return '';
    return '<section class="semua"><div class="wrap">' +
      '<header class="semua-kepala"><div><h2>Semua <em>Produk</em></h2><p class="kabut">Disangrai setelah kamu pesan.</p></div>' +
        '<a class="semua-lihat" href="/shop/">Lihat Semua</a></header>' +
      '<nav class="chip-kategori" id="chip-kategori" aria-label="Saring menurut kategori">' +
        '<a href="/shop/" data-slug="" aria-current="true"><span class="bulat">' + ikon('biji') + '</span>Semua kopi</a>' +
        kategoriDaftar(data).map(function (k) {
          return '<a href="/kategori/' + esc(k.slug) + '/" data-slug="' + esc(k.slug) + '"><span class="bulat">' +
            ikon(ikonKategori(k)) + '</span>' + esc(k.nama) + '</a>';
        }).join('') + '</nav>' +
      '<div class="grid' + (data.produk.length < 5 ? ' grid-empat' : '') + '" id="grid-beranda">' +
        produkSorot(data).slice(0, 20).map(function (p) { return kartu(data, p); }).join('') + '</div>' +
      '<p class="tengah"><a class="tombol garis-aksen" href="/shop/">Lihat Semua</a></p>' +
    '</div></section>';
  }

  // -- Artikel ----------------------------------------------------------------

  // Lama baca dihitung dari jumlah katanya, dua ratus kata semenit.
  function menitBaca(a) {
    const kata = a.blok.map(function (b) { return b.p || b.h || (b.ul || []).join(' '); }).join(' ').split(/\s+/).length;
    return Math.max(1, Math.round(kata / 200));
  }

  // Foto artikel menunjuk foto yang sudah ada di toko, bukan salinannya: kalau
  // pemilik mengganti fotonya di /admin, artikelnya ikut. Yang ditunjuk sudah
  // dihapus -- kotaknya jadi biji gambaran, bukan gambar rusak.
  function fotoArtikel(data, a, lebar, sizes, segera) {
    const f = a.foto || {};
    let gambar = '';
    if (f.seksi) {
      const s = seksiDari(data, f.seksi[0], f.seksi[1])[f.seksi[2] || 0];
      gambar = gambarSeksi(data, s, lebar, sizes, '', segera);
    } else if (f.produk) {
      const p = data.produk.find(function (x) { return x.slug === f.produk; });
      const x = p && (fotoDari(data, p.id)[f.ke || 0] || fotoDari(data, p.id)[0]);
      if (x) gambar = gambarSeksi(data, { foto_path: x.path, foto_lebar: x.lebar_tersedia }, lebar, sizes, '', segera);
    }
    return gambar || '<div class="biji" style="--tone:' + warnaBiji(a.judul) + '"></div>';
  }

  function kartuArtikel(data, a) {
    return '<a class="art-kartu" href="/artikel/' + esc(a.slug) + '/">' +
      '<div class="art-foto"' + posisi((a.foto || {}).posisi) + '>' + fotoArtikel(data, a, 400, '(max-width: 760px) 60vw, 300px') +
        '<span>' + menitBaca(a) + ' mnt baca</span></div>' +
      '<div class="art-isi"><h3>' + esc(a.judul) + '</h3><p>' + esc(a.ringkas) + '</p>' +
        '<span class="lanjut">Baca Artikel' + ikon('kanan') + '</span></div></a>';
  }

  function artikelBeranda(data) {
    const daftar = data.artikel || [];
    if (!daftar.length) return '';
    return '<section class="artikel"><div class="wrap">' +
      '<span class="kecil-aksen">Artikel &amp; Panduan Kopi</span><h2>Bekal Singkat Sebelum Menyeduh</h2>' +
      '<p class="kabut">Panduan pendek soal gilingan, penyimpanan, dan memilih kopi.</p>' +
      '<p><a class="tombol amber kotak" href="/artikel/">Semua</a></p>' +
      '<div class="art-rel">' + daftar.slice(0, 4).map(function (a) { return kartuArtikel(data, a); }).join('') + '</div>' +
      '<p class="tengah"><a class="tombol amber" href="/artikel/">Lihat Artikel Lainnya' + ikon('kanan') + '</a></p>' +
    '</div></section>';
  }

  function artikelDaftar(data) {
    return '<div class="wrap artikel">' + remah([['Beranda', '/'], ['Artikel']]) +
      '<header class="kat-kepala"><span class="kecil-aksen">Artikel &amp; Panduan Kopi</span><h1>Bekal Singkat Sebelum Menyeduh</h1></header>' +
      '<div class="art-rel">' + (data.artikel || []).map(function (a) { return kartuArtikel(data, a); }).join('') + '</div></div>';
  }

  // Blok tulisan sederhana, bukan HTML mentah di konten.js -- supaya yang
  // menyunting kalimatnya tidak perlu tahu satu tag pun, dan tidak mungkin
  // merusak tata letak halaman dengan kurung yang lupa ditutup.
  function blokTulisan(blok) {
    return blok.map(function (b) {
      // Judul bagian membawa id dari teksnya supaya bisa dituju langsung --
      // tautan Marketplace mengarah ke /kontak/#marketplace.
      if (b.h) return '<h2 id="' + idJudul(b.h) + '">' + esc(b.h) + '</h2>';
      if (b.p) return '<p>' + esc(b.p) + '</p>';
      if (b.ul) return '<ul>' + b.ul.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if (b.tombol) return '<p><a class="tombol amber" href="' + esc(b.tombol.ke) + '"' +
        (/^https?:/.test(b.tombol.ke) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(b.tombol.teks) + '</a></p>';
      if (b.tanya) return '<details class="tanya"><summary>' + esc(b.tanya.q) + '</summary><p>' + esc(b.tanya.a) + '</p></details>';
      if (b.langkah) return '<ol class="tl-langkah">' + b.langkah.map(function (x) {
        return '<li><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></li>';
      }).join('') + '</ol>';
      if (b.angka) return '<div class="tl-angka">' + b.angka.map(function (x) {
        return '<p><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></p>';
      }).join('') + '</div>';
      if (b.tabel) return '<div class="tl-tabel"><table><thead><tr>' + b.tabel.kepala.map(function (x) {
        return '<th scope="col">' + esc(x) + '</th>';
      }).join('') + '</tr></thead><tbody>' + b.tabel.baris.map(function (r) {
        return '<tr>' + r.map(function (x, i) {
          return i ? '<td>' + esc(x) + '</td>' : '<th scope="row">' + esc(x) + '</th>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
      if (b.banding) return '<div class="tl-banding">' + b.banding.map(function (x) {
        return '<div' + (x.baik ? ' class="baik"' : '') + '><h3>' + esc(x.judul) + '</h3><ul>' +
          x.isi.map(function (y) { return '<li>' + esc(y) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div>';
      return '';
    }).join('');
  }

  // Kepala gelap berfoto untuk halaman Keuntungan dan kebijakan. Fotonya foto
  // produk, jadi ikut berganti begitu pemilik mengganti foto kopinya.
  function kepalaGelap(data, kecil, judul, teks) {
    const foto = data.produk.filter(function (p) { return fotoDari(data, p.id).length; }).slice(0, 3);
    return '<div class="kepala-gelap"><div>' + remah([['Beranda', '/'], [judul]]) +
      '<small>' + esc(kecil) + '</small><h1>' + esc(judul) + '</h1><p>' + esc(teks) + '</p></div>' +
      '<div class="kepala-foto" aria-hidden="true">' + foto.map(function (p) {
        return gambarProduk(data, p, 400, '180px').replace(/ alt="[^"]*"/, ' alt=""');
      }).join('') + '</div></div>';
  }

  // Halaman kebijakan: daftar isi di kiri, isinya di kanan. Blok bertanda
  // jikaGratis hanya tayang selama promo gratis ongkirnya berjalan.
  function kebijakan(data, hal, waDasar) {
    const gratis = kalimatGratisOngkir(data);
    const blok = hal.blok.filter(function (b) { return gratis || !b.jikaGratis; }).map(function (b) {
      return b.gratisOngkir && gratis ? Object.assign({}, b, { p: b.p + ' ' + gratis }) : b;
    });
    return '<div class="wrap">' + kepalaGelap(data, 'Kebijakan', hal.judul, hal.ringkas) +
      '<div class="kbj"><nav class="kbj-isi" aria-label="Isi halaman"><b>Di halaman ini</b>' +
        blok.filter(function (b) { return b.h; }).map(function (b) {
          return '<a href="#' + idJudul(b.h) + '">' + esc(b.h) + '</a>';
        }).join('') + '</nav>' +
      '<article class="tulisan-halaman">' + blokTulisan(blok) +
        '<div class="kbj-tanya"><div><b>Masih ada yang mau ditanyakan?</b><span>Kami bantu lewat WhatsApp.</span></div>' +
          '<a class="tombol amber" href="' + esc(waDasar) + '" target="_blank" rel="noopener">Chat WhatsApp</a></div>' +
      '</article></div></div>';
  }

  // Halaman Keuntungan Belanja. Isinya di konten.js; {MINIMAL} diganti ambang
  // gratis ongkir yang berlaku, dan **tebal** jadi huruf tebal.
  function keuntungan(data) {
    const minimal = Number(data.gratisOngkirDari) > 0 ? rp(data.gratisOngkirDari) : '';
    const kaya = function (s) {
      return esc(String(s).replace(/\{MINIMAL\}/g, minimal)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    };
    const bagian = data.keuntungan.filter(function (b) { return !b.jika || (b.jika === 'gratis') === !!minimal; });
    return '<div class="wrap">' +
      kepalaGelap(data, 'Kenapa belanja di Gemeos', 'Keuntungan Belanja', 'Uang kembali 100%, ongkir yang jelas, dan kopi langsung dari roastery.') +
      '<nav class="ku-chip" aria-label="Isi halaman">' + bagian.map(function (b) {
        return '<a href="#' + b.id + '">' + ikon(b.ikon) + esc(b.label) + '</a>';
      }).join('') + '</nav>' +
      bagian.map(function (b) {
        return '<section class="ku" id="' + b.id + '">' +
          '<p class="ku-label"><i>' + ikon(b.ikon) + '</i><span>' + esc(b.label) + '<b>' + kaya(b.cap) + '</b></span></p>' +
          '<h2>' + kaya(b.judul) + '</h2><p class="kabut">' + kaya(b.teks) + '</p>' +
          '<div class="ku-kartu">' + b.kartu.map(function (x) {
            return '<div>' + '<i>' + ikon(x[0]) + '</i><p>' + kaya(x[1]) + '</p></div>';
          }).join('') +
          (b.tidak ? '<div class="tidak"><i>' + ikon('larang') + '</i><p>Tidak termasuk:</p><ul>' +
            b.tidak.map(function (x) { return '<li>' + kaya(x) + '</li>'; }).join('') + '</ul></div>' : '') + '</div>' +
          '<a class="lanjut hijau" href="' + esc(b.tautan.ke) + '">' + esc(b.tautan.teks) + ikon('kanan') + '</a>' +
        '</section>';
      }).join('') + '</div>';
  }

  function artikelHalaman(data, a) {
    const lain = (data.artikel || []).filter(function (x) { return x.slug !== a.slug; }).slice(0, 3);
    return '<div class="wrap">' + remah([['Beranda', '/'], ['Artikel', '/artikel/'], [a.judul]]) +
      '<article class="tulisan-halaman art-halaman">' +
        '<span class="kecil-aksen">' + menitBaca(a) + ' mnt baca</span><h1>' + esc(a.judul) + '</h1>' +
        '<div class="art-utama">' + fotoArtikel(data, a, 800, '(max-width: 760px) 94vw, 720px', true) + '</div>' +
        blokTulisan(a.blok) +
      '</article>' +
      (lain.length ? '<section class="lagi"><h2>Artikel lain</h2><div class="art-rel">' +
        lain.map(function (x) { return kartuArtikel(data, x); }).join('') + '</div></section>' : '') +
    '</div>';
  }

  // Cerita, berlatar gelap. Tiga angkanya dihitung dari katalog: angka yang
  // ditulis tangan di sini akan salah begitu ada produk yang ditambah.
  function ceritaBeranda(data) {
    const s = seksiSatu(data, 'home', 'cerita');
    if (!seksiTerisi(s)) return '';
    const gambar = gambarSeksi(data, s, 800, '(max-width: 760px) 94vw, 340px', '');
    const angka = [[data.produk.length, 'Jenis kopi'], [data.varian.length, 'Pilihan ukuran'], [MARKETPLACES.length, 'Toko marketplace']];

    return '<section class="cerita-gelap"><div class="wrap">' +
      (gambar ? '<div class="cg-foto">' + gambar + '</div>' : '') +
      '<div class="cg-teks"><span class="cg-plat">Cerita Kami · 2024</span>' +
        (s.judul ? '<h2>' + esc(s.judul) + '</h2>' : '') + paragraf(s.teks) +
        '<dl class="cg-angka">' + angka.map(function (x) {
          return '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>';
        }).join('') + '</dl>' +
        '<p class="cg-lencana"><span>Bersertifikat halal</span><span>Bubuk murni 100%</span><span>Sangrai per pesanan</span></p>' +
        (s.tombol_url ? '<a class="cg-lanjut" href="' + esc(s.tombol_url) + '">Baca Cerita Lengkap' + ikon('kanan') + '</a>' : '') +
      '</div></div></section>';
  }

  function testimoniBeranda(data) {
    const rows = seksiDari(data, 'home', 'testimoni').filter(function (s) { return s.teks; });
    if (!rows.length) return '';

    return '<section class="artikel"><div class="wrap">' +
      '<span class="kecil-aksen">Kata pembeli</span><h2>Yang mereka bilang setelah menyeduhnya</h2>' +
      '<div class="testimoni">' + rows.map(function (s) {
        return '<figure>' +
          '<blockquote>' + esc(s.teks) + '</blockquote>' +
          (s.judul ? '<figcaption><b>' + esc(s.judul) + '</b>' +
            (s.subjudul ? ' <span>' + esc(s.subjudul) + '</span>' : '') +
            '</figcaption>' : '') +
        '</figure>';
      }).join('') + '</div>' +
    '</div></section>';
  }

  // Kolom teks di blok ini adalah alamat, dan bagiannya hanya digambar kalau
  // alamatnya diisi. Pemilik memilih tidak memajangnya; tanpa alamat, isinya
  // tinggal tombol WhatsApp yang sudah ada di kaki halaman dan di sudut layar.
  function lokasiBeranda(data) {
    const rows = seksiDari(data, 'home', 'lokasi').filter(function (s) { return s.teks; });
    if (!rows.length) return '';

    return '<section class="artikel"><div class="wrap">' +
      '<span class="kecil-aksen">Kunjungi</span><h2>Tempat kami</h2>' +
      '<div class="lokasi">' + rows.map(function (s) {
        return '<article>' +
          (s.judul ? '<h3>' + esc(s.judul) + '</h3>' : '') +
          (s.teks ? '<p>' + esc(s.teks) + '</p>' : '') +
          '<div class="aksi">' + tombolSeksi(s, 'garis') + tombolSeksi2(s, 'garis') + '</div>' +
        '</article>';
      }).join('') + '</div>' +
    '</div></section>';
  }

  // -------------------------------------------------------------------------
  // Keranjang
  // -------------------------------------------------------------------------
  //
  // Yang disimpan di peramban hanya id varian, jumlah, dan pilihan gilingan --
  // bukan nama dan bukan harga. Keranjang bisa mengendap berhari-hari, dan
  // harga yang ikut tersimpan di sana akan tetap terpampang setelah harganya
  // naik. Nama dan harga selalu dibaca ulang dari katalog.
  //
  // Baris yang variannya sudah tidak ada di katalog -- dihapus atau
  // disembunyikan pemilik -- dikembalikan sebagai `hilang` supaya halaman
  // keranjang bisa mengatakannya, bukan diam-diam membuangnya. Barang yang
  // lenyap tanpa penjelasan membuat pembeli mengira dia salah ingat.
  // Original adalah biji pecah hasil sortir; biji utuh adalah Premium. Pembeli
  // yang memilih ukuran Original dengan gilingan "Biji" sebenarnya meminta
  // biji utuh, jadi harganya harga Premium ukuran yang sama (keputusan
  // pemilik, 2026-12-17). Pasangannya dicari lewat label di produk yang sama
  // -- "200 g Original" dengan "200 g Premium" -- tanpa peduli spasi dan
  // huruf besar. Produk tanpa pasangan Premium tidak terpengaruh.
  function gilingBiji(g) { return /^\s*biji/i.test(g || ''); }

  function kunciLabel(s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }

  function pasanganPremium(daftarVarian, v) {
    if (!v || !/original/i.test(v.label_ukuran || '')) return null;
    const cari = kunciLabel(String(v.label_ukuran).replace(/original/i, 'Premium'));
    return (daftarVarian || []).find(function (x) {
      return x.produk_id === v.produk_id && x.id !== v.id && kunciLabel(x.label_ukuran) === cari;
    }) || null;
  }

  // -------------------------------------------------------------------------
  // Promo
  // -------------------------------------------------------------------------
  //
  // Diatur pemilik di menu Diskon & Promo (tabel web_diskon). Harga di
  // web_varian selalu harga normal; potongannya dihitung di sini, sekali, waktu
  // toko dibangun, dan semua yang lain membaca hasilnya. `harga_coret` sekarang
  // hasil hitungan, bukan kolom yang diketik -- dulu pemilik harus mengubah dua
  // angka di tiap ukuran untuk memulai satu diskon, dan sekali lagi untuk
  // mengakhirinya.

  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus',
    'September', 'Oktober', 'November', 'Desember'];

  function tanggalPanjang(iso) {
    const b = String(iso || '').slice(0, 10).split('-').map(Number);
    return b.length === 3 && BULAN[b[1] - 1] ? b[2] + ' ' + BULAN[b[1] - 1] + ' ' + b[0] : '';
  }

  // Hari menurut WIB. Server yang membangun toko memakai UTC, dan lewat tengah
  // malam di Bandung tanggalnya di sana masih kemarin.
  function hariWib(milidetik) {
    return new Date(milidetik + 7 * 3600000).toISOString().slice(0, 10);
  }

  function statusPromo(p, hari) {
    if (p.aktif === false) return 'mati';
    if (p.mulai && String(p.mulai).slice(0, 10) > hari) return 'terjadwal';
    if (p.selesai && String(p.selesai).slice(0, 10) < hari) return 'berakhir';
    return 'berjalan';
  }

  function kenaPromo(data, p, v) {
    if (p.jenis !== 'potongan') return false;
    if (p.produk_id) return v.produk_id === p.produk_id;
    if (p.kategori_id) {
      return (data.produkKategori || []).some(function (x) {
        return x.produk_id === v.produk_id && x.kategori_id === p.kategori_id;
      });
    }
    return true;
  }

  function hargaPotong(harga, persen) {
    return Math.round(Number(harga) * (100 - Number(persen)) / 100);
  }

  // Diskon yang bertumpuk tidak dijumlahkan: yang terbesar yang dipakai. Dua
  // diskon 20% yang dijumlahkan menjual sebagian ukuran di bawah modal, dan
  // tidak ada yang mengetik angka 40 di mana pun.
  function terapkanPromo(data, hari) {
    const jalan = (data.diskon || []).filter(function (p) { return statusPromo(p, hari) === 'berjalan'; });
    const ongkir = jalan.filter(function (p) { return p.jenis === 'gratis_ongkir' && Number(p.minimal) > 0; })
      .reduce(function (m, p) { return !m || Number(p.minimal) < Number(m.minimal) ? p : m; }, null);

    // Yang diumumkan hanya promo yang benar-benar dipakai: diskon yang menang di
    // sedikitnya satu ukuran, dan gratis ongkir yang ambangnya paling rendah.
    const dipakai = ongkir ? [ongkir] : [];

    return Object.assign({}, data, {
      varian: (data.varian || []).map(function (v) {
        const menang = jalan.reduce(function (m, p) {
          return kenaPromo(data, p, v) && Number(p.persen) > (m ? Number(m.persen) : 0) ? p : m;
        }, null);
        if (menang && dipakai.indexOf(menang) === -1) dipakai.push(menang);
        const persen = menang ? Number(menang.persen) : 0;
        return Object.assign({}, v, persen > 0
          ? { harga: hargaPotong(v.harga, persen), harga_coret: Number(v.harga) }
          : { harga_coret: null });
      }),
      promo: dipakai.sort(function (a, b) {
        return (a.jenis === 'potongan' ? 0 : 1) - (b.jenis === 'potongan' ? 0 : 1) ||
          (Number(b.persen) || 0) - (Number(a.persen) || 0);
      }),
      gratisOngkirDari: ongkir ? Number(ongkir.minimal) : null
    });
  }

  // Untuk halaman yang menerangkan ongkir. Kosong kalau tidak ada promonya.
  function kalimatGratisOngkir(data) {
    return Number(data.gratisOngkirDari) > 0
      ? 'Gratis ongkir untuk belanja minimal ' + rp(data.gratisOngkirDari) + ', dihitung dari total harga kopi.'
      : '';
  }

  // Kalimat promonya. Dibuat dari ketentuannya supaya angkanya tidak pernah
  // tertinggal; pemilik boleh menggantinya dengan tulisannya sendiri.
  function tulisanPromo(data, p) {
    const cari = function (daftar, id) { return (daftar || []).find(function (x) { return x.id === id; }); };
    const produk = p.produk_id ? cari(data.produk, p.produk_id) : null;
    const kategori = p.kategori_id ? cari(data.kategori, p.kategori_id) : null;
    const ongkir = p.jenis === 'gratis_ongkir';
    const bawaan = ongkir
      ? 'Gratis ongkir belanja minimal ' + rp(p.minimal)
      : 'Diskon ' + String(Number(p.persen) || 0).replace('.', ',') + '% ' +
        (produk ? produk.nama : kategori ? kategori.nama : (p.produk_id || p.kategori_id) ? 'kopi pilihan' : 'semua kopi');
    const sampai = tanggalPanjang(p.selesai);

    return {
      judul: String(p.tulisan || '').trim() || bawaan,
      bawaan: bawaan,
      ket: (ongkir ? 'Dihitung dari total harga kopi' : 'Harga di toko sudah dipotong') + (sampai ? ', sampai ' + sampai : ''),
      url: produk ? '/produk/' + produk.slug + '/' : kategori ? '/kategori/' + kategori.slug + '/' : '/shop/',
      ikon: ongkir ? 'truk' : 'label'
    };
  }

  // Tepat di bawah spanduk (diminta pemilik 2026-12-30). Tanpa promo yang
  // berjalan, barisnya tidak digambar sama sekali.
  function promoBeranda(data) {
    const daftar = data.promo || [];
    if (!daftar.length) return '';
    return '<section class="promo" aria-label="Promo"><div class="wrap">' + daftar.map(function (p) {
      const t = tulisanPromo(data, p);
      return '<a class="promo-kartu" href="' + esc(t.url) + '"><span class="bulat">' + ikon(t.ikon) + '</span>' +
        '<span class="promo-isi"><b>' + esc(t.judul) + '</b><small>' + esc(t.ket) + '</small></span>' +
        ikon('kanan', 'promo-panah') + '</a>';
    }).join('') + '</div></section>';
  }

  // Harga coret hanya berarti diskon kalau lebih tinggi dari harga jual. Admin
  // menolak yang tidak, tapi baris lama atau suntingan langsung di database
  // masih bisa membawanya -- dan Rp66.000 yang dicoret Rp50.000 sambil diberi
  // tanda "Diskon" terbaca seperti harga naik. Yang seperti itu dianggap kosong.
  function coretSah(v) {
    const coret = Number(v && v.harga_coret);
    return v && coret > Number(v.harga) ? coret : null;
  }

  // Persennya dihitung dari harga, bukan ditulis tangan, dan dibulatkan ke
  // bawah supaya tidak menjanjikan lebih dari potongannya. "s/d" dipakai begitu
  // ada satu ukuran yang potongannya berbeda atau tidak ikut diskon.
  function tandaDiskon(varian) {
    const persen = varian.map(function (v) {
      const coret = coretSah(v);
      return coret === null ? 0 : Math.floor((1 - Number(v.harga) / coret) * 100 + 1e-6);
    });
    if (!varian.some(function (v) { return coretSah(v) !== null; })) return '';
    const terbesar = Math.max.apply(null, persen);
    if (terbesar < 1) return 'Diskon';
    return 'Diskon ' + (Math.min.apply(null, persen) === terbesar ? '' : 's/d ') + terbesar + '%';
  }

  // Harga besar saat halaman produk dibuka harus sama dengan yang akan ditagih
  // keranjang untuk pilihan yang sudah tertekan: ukuran pertama yang tersedia
  // dan gilingan pertama. Kalau gilingan itu "Biji" dan ukurannya Original,
  // yang dibayar harga Premium pasangannya -- dulu halaman tetap menyebut
  // harga Original sampai "Biji" diklik lagi, dan keranjang menagih lebih.
  // Markupnya sama persis dengan yang ditulis etalase.js saat pilihan diklik.
  function premiumAwal(daftarVarian, pertama, giling) {
    return pertama && gilingBiji((giling || [])[0]) ? pasanganPremium(daftarVarian, pertama) : null;
  }

  function hargaPilihan(daftarVarian, pertama, giling) {
    const v = premiumAwal(daftarVarian, pertama, giling) || pertama;
    return v ? v.harga : 0;
  }

  function hargaAwal(daftarVarian, pertama, giling) {
    const premium = premiumAwal(daftarVarian, pertama, giling);
    const coret = coretSah(premium || pertama);
    return '<p class="harga-besar" id="harga-tampil">' +
      '<b>' + rp(hargaPilihan(daftarVarian, pertama, giling)) + '</b>' +
      (coret ? '<s>' + rp(coret) + '</s>' : '') +
      (premium ? '<span class="plat">Biji utuh &middot; harga Premium</span>' : '') +
    '</p>';
  }

  function ringkasKeranjang(katalog, isi) {
    const baris = [];
    const hilang = [];
    let total = 0;
    let jumlah = 0;

    (isi || []).forEach(function (x) {
      const v = (katalog.varian || []).find(function (k) { return k.id === x.v; });
      if (!v) { hilang.push(x); return; }
      const p = (katalog.produk || []).find(function (k) { return k.id === v.produk_id; });
      if (!p) { hilang.push(x); return; }

      const qty = Math.max(1, Math.floor(Number(x.q) || 1));
      const premium = gilingBiji(x.g) ? pasanganPremium(katalog.varian, v) : null;
      const harga = Number(premium ? premium.harga : v.harga);
      const subtotal = harga * qty;
      total += subtotal;
      jumlah += qty;

      baris.push({
        varianId: v.id, qty: qty, giling: x.g || null,
        nama: p.nama, slug: p.slug, foto: p.foto || null,
        ukuran: v.label_ukuran, harga: harga, subtotal: subtotal, hargaBiji: !!premium,
        // stok null berarti tidak dibatasi. Yang dibatasi dan kurang dari qty
        // ditandai di sini, bukan saat menekan tombol lanjut -- pembeli berhak
        // tahu sebelum dia merasa pesanannya sudah beres.
        stok: (v.stok === null || v.stok === undefined) ? null : Number(v.stok),
        lebihStok: (v.stok !== null && v.stok !== undefined) && qty > Number(v.stok)
      });
    });

    return { baris: baris, hilang: hilang, total: total, jumlah: jumlah };
  }

  // -------------------------------------------------------------------------
  // Ongkos kirim
  // -------------------------------------------------------------------------
  //
  // Tarif tetap per zona, bukan tarif asli kurir. Yang menentukan tarifnya
  // pemilik, di /admin, dan seluruh aturannya ada di tiga fungsi ini supaya
  // angka yang dilihat pembeli sebelum membayar dan angka yang dihitung ulang
  // sebelum pesanan dibuat tidak pernah datang dari dua tempat berbeda.

  function normal(teks) {
    return String(teks == null ? '' : teks).trim().toLowerCase();
  }

  // Zona yang dimatikan tidak ikut dicari: mematikannya berarti daerah itu
  // sedang tidak dilayani, dan zona yang tetap ketemu akan membiarkan pembeli
  // di sana menyelesaikan pesanan yang tidak akan pernah dikirim.
  function zonaUntuk(daftarZona, provinsi) {
    const cari = normal(provinsi);
    if (!cari) return null;
    return (daftarZona || []).find(function (z) {
      return z.aktif && (z.provinsi || []).some(function (p) { return normal(p) === cari; });
    }) || null;
  }

  // Berat kirim, bukan berat kopi. Yang pertama sudah termasuk kemasan dan
  // itulah yang ditagih ekspedisi; yang kedua untuk memotong stok.
  function beratKeranjang(katalog, isi) {
    return (isi || []).reduce(function (t, x) {
      const v = (katalog.varian || []).find(function (k) { return k.id === x.v; });
      if (!v) return t;
      const qty = Math.max(1, Math.floor(Number(x.q) || 1));
      return t + Number(v.berat_kirim_g || 0) * qty;
    }, 0);
  }

  function hitungOngkir(opsi) {
    const zona = opsi && opsi.zona;
    const berat = Number(opsi && opsi.beratGram) || 0;

    // null, bukan nol. Nol adalah keterangan bahwa kirimnya gratis, dan itu
    // jawaban yang salah untuk "kami belum tahu ongkirnya ke sana".
    if (!zona || berat <= 0) return null;

    // Ekspedisi menagih per kilogram dan membulatkan ke atas. Membulatkan ke
    // bawah berarti toko menombok selisihnya di tiap pesanan, diam-diam.
    const kg = Math.ceil(berat / 1000);
    const penuh = Number(zona.tarif_per_kg) * kg;

    // Ambang dibandingkan dengan harga barang saja. Kalau ongkirnya ikut
    // dihitung, pesanan bisa lolos ambang justru karena ongkirnya mahal.
    const ambang = Number(opsi.gratisDari) || 0;
    const subtotal = Number(opsi.subtotal) || 0;
    const gratis = ambang > 0 && subtotal >= ambang;

    return {
      zona: zona.nama,
      tarifPerKg: Number(zona.tarif_per_kg),
      kg: kg,
      ongkir: gratis ? 0 : penuh,
      gratis: gratis,
      // Yang ditanggung toko tetap dicatat. Gratis ongkir adalah biaya
      // pemasaran, dan biaya yang tercatat nol tidak pernah bisa dinilai.
      ditanggungToko: gratis ? penuh : 0
    };
  }

  // -------------------------------------------------------------------------
  // Checkout
  // -------------------------------------------------------------------------

  // Nomor Indonesia punya empat bentuk yang sama-sama lazim diketik: 08xx,
  // 8xx, 62xx, dan +62xx. Diseragamkan ke satu bentuk supaya yang tersimpan di
  // pesanan cuma satu rupa -- dua rupa berarti pemilik tidak bisa mencari
  // pembeli yang sama dua kali.
  //
  // null berarti bukan nomor ponsel Indonesia yang bisa dihubungi. Kurir
  // menghubungi penerima lewat nomor ini dan yang dipakai selalu ponsel, jadi
  // nomor rumah ditolak: paket nyasar tanpa nomor yang bisa dihubungi adalah
  // paket yang hilang.
  function normalTelepon(teks) {
    const angka = String(teks == null ? '' : teks).replace(/[^0-9]/g, '');
    if (!angka) return null;

    let inti = angka;
    if (inti.indexOf('62') === 0) inti = inti.slice(2);
    else if (inti.indexOf('0') === 0) inti = inti.slice(1);

    // Ponsel Indonesia selalu diawali 8, dan panjangnya 9-12 angka setelah
    // kode negara.
    if (inti.indexOf('8') !== 0) return null;
    if (inti.length < 9 || inti.length > 12) return null;

    return '62' + inti;
  }

  // Sengaja longgar: yang dicari bentuk yang masih masuk akal, bukan alamat
  // yang dijamin ada. Satu-satunya cara membuktikan sebuah email hidup adalah
  // mengirim ke sana, dan itu bukan tugas formulir.
  function emailMasukAkal(teks) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(teks || '').trim());
  }

  function periksaAlamat(isian, daftarZona) {
    const ambil = function (k) { return String((isian && isian[k]) || '').trim(); };
    const galat = {};

    const nama = ambil('nama');
    if (!nama) galat.nama = 'Nama penerima wajib diisi.';

    const email = ambil('email').toLowerCase();
    // Boleh kosong: konfirmasi dan nomor resi dikirim di chat WhatsApp.
    if (email && !emailMasukAkal(email)) galat.email = 'Email ini sepertinya keliru.';

    const telepon = normalTelepon(ambil('telepon'));
    if (!ambil('telepon')) galat.telepon = 'Nomor WhatsApp wajib diisi.';
    else if (!telepon) galat.telepon = 'Isi nomor ponsel Indonesia, misalnya 0812xxxxxxx.';

    // Sebaris seperti "Bandung" tidak cukup untuk diantar ke pintu.
    const jalan = ambil('alamat');
    if (!jalan) galat.alamat = 'Alamat lengkap wajib diisi.';
    else if (jalan.length < 12) galat.alamat = 'Tulis lebih lengkap: nama jalan, nomor, RT/RW.';

    if (!ambil('kota')) galat.kota = 'Kota atau kabupaten wajib diisi.';

    const provinsi = ambil('provinsi');
    if (!provinsi) galat.provinsi = 'Provinsi wajib dipilih.';
    else if (!zonaUntuk(daftarZona, provinsi)) {
      galat.provinsi = 'Maaf, kami belum mengirim ke provinsi ini.';
    }

    const pos = ambil('kode_pos');
    if (!pos) galat.kode_pos = 'Kode pos wajib diisi.';
    else if (!/^[0-9]{5}$/.test(pos)) galat.kode_pos = 'Kode pos Indonesia lima angka.';

    return {
      ok: Object.keys(galat).length === 0,
      galat: galat,
      bersih: {
        nama: nama, email: email, telepon: telepon, alamat: jalan,
        kota: ambil('kota'), provinsi: provinsi, kode_pos: pos,
        catatan: ambil('catatan'), titik: titikSah(ambil('titik'))
      }
    };
  }

  // Titik di peta, 'lat,lng'. Di luar Indonesia atau bukan angka dianggap tidak
  // ada: titiknya jadi tautan di pesan WhatsApp, dan isinya datang dari peramban.
  function titikSah(s) {
    const x = String(s === null || s === undefined ? '' : s).split(',');
    if (x.length !== 2 || !x[0].trim() || !x[1].trim()) return '';
    const lat = Number(x[0]), lng = Number(x[1]);
    if (!(lat >= -11.5 && lat <= 6.5 && lng >= 94.5 && lng <= 141.5)) return '';
    return lat.toFixed(6) + ',' + lng.toFixed(6);
  }

  // Seluruh angka yang dilihat pembeli di halaman checkout, dari satu tempat.
  // Angka-angka ini dihitung ulang di server sebelum pesanan dibuat; kalau
  // aturannya tersebar, yang berbeda bukan cuma angkanya tapi kepercayaannya.
  function ringkasPesanan(katalog, isi, alamat, daftarZona, gratisDari) {
    const keranjang = ringkasKeranjang(katalog, isi);
    const zona = zonaUntuk(daftarZona, alamat && alamat.provinsi);
    const ongkir = hitungOngkir({
      zona: zona,
      beratGram: beratKeranjang(katalog, isi),
      subtotal: keranjang.total,
      gratisDari: gratisDari
    });

    const adaYangLebihStok = keranjang.baris.some(function (b) { return b.lebihStok; });

    return {
      baris: keranjang.baris,
      subtotal: keranjang.total,
      ongkir: ongkir,
      // null, bukan subtotal. Selama ongkirnya belum diketahui, tidak ada
      // angka jujur yang bisa disebut sebagai total yang harus dibayar.
      total: ongkir ? keranjang.total + ongkir.ongkir : null,
      bolehLanjut: keranjang.baris.length > 0 && !adaYangLebihStok && !!ongkir
    };
  }

  // Pesan pesanan lengkap. Sampai pembayaran di website ada, pesan inilah
  // pesanannya -- bukan pengantar menuju pesanan. Yang kurang di sini berubah
  // jadi pertanyaan balik lewat chat, dan tiap pertanyaan balik adalah
  // kesempatan pembeli berubah pikiran.
  function pesanCheckout(ringkas, alamat) {
    const barang = ringkas.baris.map(function (b) {
      return '- ' + b.nama + ' ' + b.ukuran +
        (b.giling ? ' (' + b.giling + ')' : '') +
        (b.hargaBiji ? ' [biji utuh, harga Premium]' : '') +
        ' x' + b.qty + ' = ' + rp(b.subtotal);
    });

    const o = ringkas.ongkir;
    const namaOngkir = o && (o.kurir
      ? o.kurir + (o.lama ? ' (' + o.lama + ')' : '')
      : o.zona + ' ' + o.kg + ' kg');
    const barisOngkir = o
      ? 'Ongkir ' + namaOngkir + ': ' + (o.gratis
          ? 'gratis'
          : rp(o.ongkir) + (o.kurir && o.ditanggungToko
              ? ' (setelah gratis ongkir ' + rp(o.ditanggungToko) + ')' : ''))
      : 'Ongkir: belum dihitung';

    const bagian = [
      'Halo Gemeos Coffee, saya mau pesan:',
      '',
      barang.join('\n'),
      '',
      'Subtotal: ' + rp(ringkas.subtotal),
      barisOngkir,
      'Total: ' + (ringkas.total === null ? 'menunggu ongkir' : rp(ringkas.total)),
      '',
      'Kirim ke:',
      alamat.nama,
      alamat.telepon
    ].concat(alamat.email ? [alamat.email] : [], [
      alamat.alamat,
      (alamat.kecamatan ? 'Kec. ' + alamat.kecamatan + ', ' : '') +
        alamat.kota + ', ' + alamat.provinsi + ' ' + alamat.kode_pos
    ], alamat.titik ? ['Titik lokasi: https://www.google.com/maps?q=' + alamat.titik] : []);

    if (alamat.catatan) bagian.push('', 'Catatan: ' + alamat.catatan);

    return bagian.join('\n');
  }

  // -------------------------------------------------------------------------
  // Ongkir asli kurir
  // -------------------------------------------------------------------------
  //
  // Tarifnya datang dari fungsi `ongkir` di Supabase: { berat, pilihan }, dengan
  // pilihan terurut dari yang termurah. Kalau fungsi itu tidak bisa dipakai,
  // checkout kembali ke tarif per wilayah di atas dan tidak satu pun dari
  // bagian ini terpanggil.

  // Gratis ongkir menanggung kurir termurah. Kurir yang lebih cepat tetap boleh
  // dipilih, dan pembeli hanya membayar selisihnya -- kalau semuanya gratis,
  // yang dipilih selalu yang paling mahal dan tagihannya jatuh ke toko.
  function ditanggung(tarif, subtotal, gratisDari) {
    const ambang = Number(gratisDari) || 0;
    return ambang > 0 && Number(subtotal) >= ambang ? tarif.pilihan[0].harga : 0;
  }

  function kurirTerpilih(tarif, kode) {
    return tarif.pilihan.find(function (p) { return p.kode === kode; }) || tarif.pilihan[0];
  }

  // Mengganti ongkir wilayah di sebuah ringkasan dengan tarif kurir. Tanpa
  // tarif, ongkirnya kosong -- bukan ongkir wilayah yang sudah ada di sana.
  function pakaiKurir(ringkas, tarif, kode, gratisDari) {
    let ongkir = null;
    if (tarif && (tarif.pilihan || []).length) {
      const p = kurirTerpilih(tarif, kode);
      const potong = ditanggung(tarif, ringkas.subtotal, gratisDari);
      ongkir = {
        kode: p.kode,
        kurir: p.kurir + ' ' + p.layanan,
        lama: p.lama,
        ongkir: p.harga - potong,
        gratis: p.harga - potong <= 0,
        ditanggungToko: potong
      };
    }
    return Object.assign({}, ringkas, {
      ongkir: ongkir,
      total: ongkir ? ringkas.subtotal + ongkir.ongkir : null,
      bolehLanjut: !!ongkir && ringkas.baris.length > 0 &&
        !ringkas.baris.some(function (b) { return b.lebihStok; })
    });
  }

  // Kota, provinsi, dan kode pos diisi oleh kecamatan yang dipilih dari daftar,
  // jadi yang ditegur cukup satu kotak itu. Wilayahnya tidak dicocokkan ke zona:
  // yang menentukan sampai tidaknya adalah kurir.
  function periksaTujuan(isian) {
    const h = periksaAlamat(isian, [{ aktif: true, provinsi: [isian && isian.provinsi] }]);
    const galat = Object.assign({}, h.galat);
    ['kota', 'provinsi', 'kode_pos'].forEach(function (k) { delete galat[k]; });
    if (!(isian && isian.area_id)) galat.area = 'Pilih kecamatanmu dari daftar yang muncul.';
    return {
      ok: Object.keys(galat).length === 0,
      galat: galat,
      bersih: Object.assign({}, h.bersih, { kecamatan: String((isian && isian.kecamatan) || '').trim() })
    };
  }

  function daftarArea(area) {
    return (area || []).map(function (a) {
      return '<li><button type="button" class="co-area" data-id="' + esc(a.id) + '">' + esc(a.nama) + '</button></li>';
    }).join('');
  }

  function daftarKurir(tarif, kode, subtotal, gratisDari) {
    const terpilih = kurirTerpilih(tarif, kode);
    const potong = ditanggung(tarif, subtotal, gratisDari);
    return '<div class="co-kurir" role="radiogroup" aria-label="Pilih kurir">' +
      tarif.pilihan.map(function (p) {
        const bayar = p.harga - potong;
        return '<label class="co-pilih"><input type="radio" name="co-kurir" value="' + esc(p.kode) + '"' +
            (p === terpilih ? ' checked' : '') + '>' +
          '<span class="co-pilih-nama"><b>' + esc(p.kurir) + ' ' + esc(p.layanan) + '</b>' +
            (p.lama ? '<small>Perkiraan ' + esc(p.lama) + '</small>' : '') + '</span>' +
          '<span class="co-pilih-harga">' + (potong ? '<s>' + rp(p.harga) + '</s> ' : '') +
            '<b>' + (bayar <= 0 ? 'Gratis' : rp(bayar)) + '</b></span></label>';
      }).join('') + '</div>';
  }

  // `menunggu` ditulis di tempat ongkir selama tarifnya belum ada: pembeli perlu
  // tahu apa yang kurang, bukan cuma melihat garis kosong.
  function ringkasanKurir(ringkas, menunggu) {
    const o = ringkas.ongkir;
    const jumlah = ringkas.baris.reduce(function (t, b) { return t + b.qty; }, 0);
    return '<ul class="co-ringkas">' +
      ringkas.baris.map(function (b) {
        return '<li><span>' + esc(b.nama) + ' ' + esc(b.ukuran) + (b.giling ? ' &middot; ' + esc(b.giling) : '') +
          ' &times;' + b.qty + '</span><b>' + rp(b.subtotal) + '</b></li>';
      }).join('') +
      '<li class="co-antara"><span>Subtotal (' + jumlah + ' barang)</span><b>' + rp(ringkas.subtotal) + '</b></li>' +
      '<li><span>Ongkir' + (o ? ' ' + esc(o.kurir) : '') + '</span><b>' +
        (o ? (o.gratis ? 'Gratis' : rp(o.ongkir)) : esc(menunggu)) + '</b></li>' +
      '<li class="co-total"><span>Total</span><b>' + (ringkas.total === null ? '&mdash;' : rp(ringkas.total)) + '</b></li>' +
    '</ul>';
  }

  // Pesan WhatsApp untuk satu keranjang. Sementara pembayaran di website belum
  // ada, ini yang menutup penjualan -- jadi isinya harus cukup untuk pemilik
  // menyiapkan pesanan tanpa bertanya balik: ukuran, gilingan, jumlah, harga.
  // Ambangnya dibandingkan dengan harga kopi yang benar-benar dibayar, sesudah
  // diskon -- sama dengan hitungOngkir() di checkout.
  function dapatGratisOngkir(ringkas, gratisDari) {
    return Number(gratisDari) > 0 && ringkas.total >= Number(gratisDari);
  }

  function pesanWhatsapp(ringkas, alamatToko, gratisDari) {
    const baris = ringkas.baris.map(function (b) {
      return '- ' + b.nama + ' ' + b.ukuran +
        (b.giling ? ' (' + b.giling + ')' : '') +
        (b.hargaBiji ? ' [biji utuh, harga Premium]' : '') +
        ' x' + b.qty + ' = ' + rp(b.subtotal);
    });
    return 'Halo Gemeos Coffee, saya mau pesan:\n\n' + baris.join('\n') +
      '\n\nTotal: ' + rp(ringkas.total) + (dapatGratisOngkir(ringkas, gratisDari)
        ? ' (gratis ongkir, belanja minimal ' + rp(gratisDari) + ')'
        : ' (belum termasuk ongkir)') +
      (alamatToko ? '\n' + alamatToko : '');
  }

  // Kaki halaman keranjang. Pesanan ditutup di WhatsApp (pemilik, 2026-12-17):
  // tombol utamanya membuka chat berisi seluruh pesanan, dan ongkir disebut di
  // sana setelah pembeli mengirim alamat. Dulu tombol utamanya "Isi alamat
  // pengiriman" ke /checkout/ dan WhatsApp cuma tautan kecil di bawahnya, jadi
  // pembeli yang sudah memilih kopi masih disuruh mengisi formulir dulu.
  function kakiKeranjang(ringkas, waDasar, gratisDari) {
    const gratis = dapatGratisOngkir(ringkas, gratisDari);
    const tujuan = waDasar
      ? waDasar + '?text=' + encodeURIComponent(pesanWhatsapp(ringkas, null, gratisDari))
      : '/kontak/';
    return '<div class="k-kaki"><h2>Ringkasan belanja</h2>' +
      '<p class="k-total"><span>Total</span><b>' + rp(ringkas.total) + '</b></p>' +
      (Number(gratisDari) > 0
        ? '<p class="k-gratis' + (gratis ? ' dapat' : '') + '">' + ikon('truk') + '<span>' + (gratis
            ? 'Kamu dapat gratis ongkir.'
            : 'Tambah <b>' + rp(Number(gratisDari) - ringkas.total) + '</b> lagi untuk gratis ongkir.') + '</span></p>'
        : '') +
      (gratis ? '' : '<p class="plat">Belum termasuk ongkos kirim. Ongkirnya dihitung di checkout ' +
        'setelah kamu mengisi alamat.</p>') +
      '<a class="tombol amber" href="/checkout/">Lanjut ke checkout</a>' +
      '<a class="tombol garis" href="' + esc(tujuan) + '"' +
        (waDasar ? ' target="_blank" rel="noopener"' : '') + '>Pesan lewat WhatsApp</a>' +
      '<a class="k-lagi" href="/shop/">Tambah kopi lain</a>' +
    '</div>';
  }

  // Sama seperti keranjang: dibangun kosong, diisi di peramban. Isinya keranjang
  // satu orang ditambah alamat yang sedang dia ketik, dan tidak satu pun dari
  // itu boleh ikut ke berkas HTML yang dikirim ke semua orang.
  function checkout(waDasar, fungsiOngkir) {
    return '<div class="wrap"><section class="checkout">' +
      '<h1>Checkout</h1>' +
      '<ol class="co-langkah">' +
        '<li class="sudah"><a href="/keranjang/"><i>1</i>Keranjang</a></li>' +
        '<li class="kini" aria-current="step"><i>2</i>Alamat</li>' +
        '<li><i>3</i>Kirim</li></ol>' +
      '<div id="checkout-isi" data-wa="' + esc(waDasar || '') + '" data-ongkir="' + esc(fungsiOngkir || '') + '">' +
        '<p class="plat">Memuat pesanan...</p></div>' +
      '<noscript><p class="plat">Checkout membutuhkan JavaScript. ' +
        'Kamu tetap bisa memesan lewat WhatsApp di halaman Kontak.</p></noscript>' +
    '</section></div>';
  }

  // Halaman untuk alamat yang tidak ada. build.js menulisnya sebagai 404.html,
  // dan Cloudflare Pages menyajikannya dengan status 404 untuk alamat apa pun
  // yang tidak cocok. Tanpa berkas itu, alamat yang salah dijawab halaman depan
  // dengan status 200, dan pembeli dari tautan produk yang slug-nya sudah
  // diganti mendarat di sana tanpa tahu kenapa.
  function tidakDitemukan() {
    return '<div class="wrap"><article class="tulisan-halaman">' +
      '<span class="plat">404</span>' +
      '<h1>Halaman tidak ditemukan</h1>' +
      '<p>Alamat ini tidak ada, atau produknya sudah pindah alamat. Kopinya kemungkinan masih ada ' +
        'di katalog.</p>' +
      '<p><a class="tombol amber" href="/shop/">Lihat katalog</a> ' +
        '<a class="tombol garis" href="/">Ke halaman depan</a></p>' +
    '</article></div>';
  }

  // Halaman keranjang dibangun kosong dan diisi di peramban: isinya milik satu
  // pengunjung, tidak boleh ikut ke berkas HTML yang sama untuk semua orang.
  function keranjang(waDasar) {
    return '<div class="wrap">' + remah([['Beranda', '/'], ['Keranjang']]) + '<section class="keranjang">' +
      '<h1>Keranjang</h1>' +
      // Nomor WhatsApp-nya dititipkan lewat atribut, bukan ditulis di
      // etalase.js: satu-satunya tempat nomor itu didefinisikan adalah
      // konten.js, dan menyalinnya ke berkas kedua adalah cara nomor lama
      // bertahan di satu tempat setelah diganti di tempat lain.
      '<div id="keranjang-isi" data-wa="' + esc(waDasar || '') + '">' +
        '<p class="plat">Memuat keranjang...</p></div>' +
      '<noscript><p class="plat">Keranjang membutuhkan JavaScript. ' +
        'Kamu tetap bisa memesan lewat WhatsApp atau marketplace kami di halaman Kontak.</p></noscript>' +
    '</section></div>';
  }

  function beranda(data) {
    if (data.produk.length === 0 && !seksiTerisi(seksiSatu(data, 'home', 'hero'))) return kosongTotal();

    return spandukUtama(data) +
      promoBeranda(data) +
      kategoriBeranda(data) +
      semuaProduk(data) +
      pilihanBeranda(data) +
      kenapaBeranda(data) +
      artikelBeranda(data) +
      testimoniBeranda(data) +
      ceritaBeranda(data) +
      lokasiBeranda(data);
  }

  // Halaman "Tentang Kami". Kosong sampai pemiliknya menulis: yang pantas ada di
  // sini -- sejak kapan, oleh siapa, kenapa -- tidak ada di data mana pun, dan
  // mengarangnya berarti menaruh klaim palsu justru di halaman yang dibuka orang
  // untuk memutuskan apakah toko ini bisa dipercaya.
  function tentang(data) {
    const kepala = seksiSatu(data, 'tentang', 'hero');
    const isi = seksiDari(data, 'tentang', 'isi').filter(seksiTerisi);

    if (!seksiTerisi(kepala) && !isi.length) {
      return '<div class="wrap"><div class="kosong">' +
        '<span class="plat">Tentang Kami</span>' +
        '<h1>Halamannya sedang ditulis</h1>' +
        '<p>Sementara ini, kopinya bisa dilihat di katalog.</p>' +
        '<a class="tombol" href="/shop/">Lihat katalog</a>' +
      '</div></div>';
    }

    return '<div class="wrap">' +
      '<section class="tentang-kepala">' +
        '<span class="plat">' + esc((kepala && kepala.subjudul) || 'Tentang Kami') + '</span>' +
        '<h1>' + esc((kepala && kepala.judul) || 'Gemeos Coffee') + '</h1>' +
        (kepala && kepala.teks ? '<div class="tulisan">' + paragraf(kepala.teks) + '</div>' : '') +
        (kepala && kepala.foto_path
          ? '<div class="tentang-foto">' +
              gambarSeksi(data, kepala, 1600, '(max-width: 1200px) 92vw, 1152px', kepala.judul || '') +
            '</div>'
          : '') +
      '</section>' +
      isi.map(function (s) {
        const gambar = gambarSeksi(data, s, 800, '(max-width: 900px) 92vw, 45vw', s.judul || '');
        return '<section class="cerita">' +
          (gambar ? '<div class="cerita-foto">' + gambar + '</div>' : '') +
          '<div class="cerita-teks">' +
            (s.judul ? '<h2>' + esc(s.judul) + '</h2>' : '') +
            '<div class="tulisan">' + paragraf(s.teks) + '</div>' +
            tombolSeksi(s, 'garis') +
          '</div>' +
        '</section>';
      }).join('') +
    '</div>';
  }

  function lipat(judul, isi, terbuka, nama) {
    return '<details class="lipat"' + (terbuka ? ' open' : '') + '><summary>' + (nama ? ikon(nama) : '') +
      '<span>' + judul + '</span>' + ikon('bawah', 'lipat-tanda') + '</summary><div class="lipat-isi">' + isi + '</div></details>';
  }

  function keterangan(data, p) {
    const varian = varianDari(data, p.id);
    const baris = [
      ['Origin', p.origin], ['Proses', p.proses], ['Profil roast', p.roast],
      ['Ketinggian', p.altitude], ['Varietas', p.varietas], ['Catatan rasa', p.catatan_rasa],
      ['Ukuran', varian.map(function (v) { return v.label_ukuran; }).join(', ')],
      ['Pilihan gilingan', (p.opsi_giling || []).join(', ')]
    ].filter(function (b) { return b[1]; });

    return (baris.length
      ? lipat('Informasi Produk', '<table><tbody>' + baris.map(function (b) {
          return '<tr><th>' + esc(b[0]) + '</th><td>' + esc(b[1]) + '</td></tr>';
        }).join('') + '</tbody></table>', true)
      : '') +
      (p.deskripsi || p.ringkas ? lipat('Deskripsi', paragraf(p.deskripsi || p.ringkas), true) : '');
  }

  // Tiga lajur: foto, keterangan dan pilihan, lalu kartu pembelian yang ikut
  // bergulir. Di HP kartunya jadi bilah tombol yang menempel di dasar layar.
  function produk(data, p) {
    // Satu produk bisa berada di beberapa kategori; remah hanya muat satu, jadi
    // yang dipakai yang pertama menurut urutan pilihan pemilik.
    const utama = kategoriProduk(data, p.id)[0] || null;
    const varian = varianDari(data, p.id);
    const foto = fotoDari(data, p.id);
    const habis = produkHabis(data, p);
    const pertama = varian.find(function (v) { return !varianHabis(v); }) || varian[0];

    const kecil = foto.length > 1
      ? '<div class="galeri-kecil" id="galeri-kecil">' + foto.map(function (f, i) {
          return '<button type="button" data-foto="' + i + '" aria-pressed="' + (i === 0) + '" ' +
            'aria-label="Foto ' + (i + 1) + '"><img src="' + esc(urlFoto(data.basisFoto, f, 400)) +
            '" data-besar="' + esc(urlFoto(data.basisFoto, f, 800)) +
            '" alt="" width="160" height="160" loading="lazy"></button>';
        }).join('') + '</div>'
      : '';

    const opsiUkuran = varian.map(function (v) {
      const premium = pasanganPremium(varian, v);
      return '<button type="button" data-varian="' + v.id + '" data-harga="' + v.harga +
        '" data-coret="' + (coretSah(v) || '') + '" data-habis="' + varianHabis(v) +
        (premium ? '" data-harga-biji="' + premium.harga + '" data-coret-biji="' + (coretSah(premium) || '') : '') +
        '" aria-pressed="' + (v === pertama) + '"' + (varianHabis(v) ? ' disabled' : '') + '>' +
        esc(v.label_ukuran) + '</button>';
    }).join('');

    const giling = p.opsi_giling || [];
    const opsiGiling = giling.map(function (g, i) {
      return '<button type="button" aria-pressed="' + (i === 0) + '">' + esc(g) + '</button>';
    }).join('');

    const lain = data.produk.filter(function (x) { return x.id !== p.id; }).slice(0, 5);
    const dipilih = [pertama && pertama.label_ukuran, giling[0]].filter(Boolean).join(', ');

    return '' +
      '<div class="wrap hal-produk">' +
        remah([['Beranda', '/'], ['Katalog', '/shop/']]
          .concat(utama ? [[utama.nama, '/kategori/' + utama.slug + '/']] : []).concat([[p.nama]])) +
        '<div class="produk-atas">' +
          '<div class="galeri">' +
            '<div class="galeri-utama" id="galeri-utama">' +
              (habis ? '<span class="tanda habis">Habis</span>' : '') +
              gambarProduk(data, p, 800, '(max-width: 900px) 100vw, 420px', true) +
            '</div>' +
            kecil +
          '</div>' +
          '<div class="info">' +
            '<h1>' + esc(p.nama) + '</h1>' +
            hargaAwal(varian, pertama, giling) +
            '<ul class="janji"><li>Bubuk murni 100%</li><li>Bersertifikat halal</li><li>Sangrai per pesanan</li></ul>' +
            lipat('Kirim ke seluruh Indonesia<small>Siap kirim 1–2 hari kerja</small>',
              '<p>Kopinya disangrai dan dikemas dalam 1 sampai 2 hari kerja setelah pembayaran diterima, lalu diserahkan ' +
              'ke kurir. Ongkirnya dihitung dari daerah tujuan dan berat paket, dan terlihat waktu kamu mengisi alamat. ' + esc(kalimatGratisOngkir(data)) + ' <a href="/pengiriman/">Info pengiriman</a></p>', false, 'truk') +
            lipat('Jaminan uang kembali 100%<small>Barang bermasalah, hilang, atau diretur</small>',
              '<p>Hubungi kami paling lambat 3 hari setelah paket diterima, dengan 1 sampai 3 foto produk dan kemasannya. ' +
              'Kemasan kopinya jangan dibuka dulu. <a href="/retur/">Syarat lengkapnya</a></p>', false, 'perisai') +
            (varian.length
              ? '<div class="varian"><h2>Pilih varian</h2>' +
                '<div class="pilihan"><span>Ukuran</span><div class="opsi" id="opsi-ukuran">' + opsiUkuran + '</div></div>' +
                (giling.length
                  ? '<div class="pilihan"><span>Gilingan</span><div class="opsi" id="opsi-giling">' + opsiGiling + '</div>' +
                    '<a class="lanjut" href="/artikel/panduan-gilingan-kopi/">Bingung memilih gilingan?' + ikon('kanan') + '</a></div>'
                  : '') + '</div>'
              : '') +
            keterangan(data, p) +
          '</div>' +
          '<aside class="atur" id="atur-pembelian"><h2>Atur pembelian</h2>' +
            '<dl><div><dt>Varian</dt><dd id="atur-varian">' + esc(dipilih) + '</dd></div>' +
              (habis ? '' : '<div><dt>Jumlah</dt><dd><span class="langkah"><button type="button" id="atur-kurang" aria-label="Kurangi jumlah" disabled>&minus;</button>' +
                '<output id="atur-jumlah">1</output><button type="button" id="atur-tambah" aria-label="Tambah jumlah">+</button></span></dd></div>') +
              '<div><dt>Stok</dt><dd id="stok-tampil">' +
                (habis ? '<span class="habis-teks">Habis</span>' : '<span class="siap-teks">Siap dikirim</span>') + '</dd></div>' +
              '<div class="atur-total"><dt>Subtotal</dt><dd id="atur-subtotal">' + rp(hargaPilihan(varian, pertama, giling)) + '</dd></div></dl>' +
            (habis
              ? '<button class="tombol mati" type="button" disabled>Stok habis</button>'
              : '<div class="atur-tombol"><button class="tombol amber" type="button" id="tambah-keranjang" data-produk="' + p.id + '">+ Keranjang</button>' +
                '<button class="tombol garis-aksen" type="button" id="beli-langsung">Beli Langsung</button></div>' +
                '<p class="tambah-kabar" id="tambah-kabar" role="status" hidden></p>') +
            '<a class="atur-chat" href="/kontak/">' + ikon('chat') + '<span>Chat penjual</span></a>' +
            // Marketplace tetap ditawarkan sebagai jalan kedua, tapi ikut hilang
            // waktu stoknya habis. Menawarkan tombol beli di halaman yang baru
            // saja mengatakan habis membatalkan keterangan itu.
            (habis ? '' : '<div class="marketplace-beli"><span>Juga tersedia di</span><div class="marketplace-tombol">' +
              tombolMarketplace('tombol garis mungil') + '</div></div>') +
          '</aside>' +
        '</div>' +
        (lain.length
          ? '<section class="lagi"><h2>Produk lain</h2><div class="grid">' +
              lain.map(function (x) { return kartu(data, x); }).join('') + '</div></section>'
          : '') +
      '</div>';
  }

  const API = {
    esc: esc, rp: rp, slugKategori: slugKategori, ringkasan: ringkasan,
    urlFoto: urlFoto, srcsetFoto: srcsetFoto, ikon: ikon, ikonKategori: ikonKategori, remah: remah,
    varianDari: varianDari, fotoDari: fotoDari,
    produkHabis: produkHabis, hargaTerendah: hargaTerendah,
    kategoriDaftar: kategoriDaftar, produkKategori: produkKategori,
    hariWib: hariWib, statusPromo: statusPromo, kenaPromo: kenaPromo, hargaPotong: hargaPotong,
    terapkanPromo: terapkanPromo, kalimatGratisOngkir: kalimatGratisOngkir, tulisanPromo: tulisanPromo, promoBeranda: promoBeranda,
    kataCari: kataCari, produkSorot: produkSorot,
    ringkasKeranjang: ringkasKeranjang, pesanWhatsapp: pesanWhatsapp, kakiKeranjang: kakiKeranjang,
    zonaUntuk: zonaUntuk, beratKeranjang: beratKeranjang, hitungOngkir: hitungOngkir,
    normalTelepon: normalTelepon, periksaAlamat: periksaAlamat,
    ringkasPesanan: ringkasPesanan, pesanCheckout: pesanCheckout,
    keranjang: keranjang, checkout: checkout, tidakDitemukan: tidakDitemukan,
    kategoriProduk: kategoriProduk,
    seksiDari: seksiDari, seksiSatu: seksiSatu, seksiTerisi: seksiTerisi,
    beranda: beranda, shop: shop, tentang: tentang, produk: produk,
    spandukUtama: spandukUtama,
    spandukUtuh: spandukUtuh, kategoriBeranda: kategoriBeranda, kartuKategori: kartuKategori,
    kenapaBeranda: kenapaBeranda, semuaProduk: semuaProduk, ceritaBeranda: ceritaBeranda,
    artikelDaftar: artikelDaftar, artikelHalaman: artikelHalaman, menitBaca: menitBaca,
    fotoArtikel: fotoArtikel, blokTulisan: blokTulisan, kebijakan: kebijakan, keuntungan: keuntungan,
    titikSah: titikSah,
    MARKETPLACE: MARKETPLACE,
    saringAktif: saringAktif,
    posisiSpandukBerikut: posisiSpandukBerikut,
    pakaiKurir: pakaiKurir, periksaTujuan: periksaTujuan, daftarArea: daftarArea,
    daftarKurir: daftarKurir, ringkasanKurir: ringkasanKurir,
    faq: faq,
    faqJsonld: faqJsonld,
    MARKETPLACES: MARKETPLACES
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else akar.RENDER = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
