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
  function kataCari(data, p) {
    const bagian = [p.nama, p.origin, p.proses, p.roast, p.varietas, p.catatan_rasa, p.ringkas];
    kategoriProduk(data, p.id).forEach(function (k) { bagian.push(k.nama); });
    varianDari(data, p.id).forEach(function (v) { bagian.push(v.label_ukuran); });
    return bagian.filter(Boolean).join(' ').toLowerCase();
  }

  // Kartu tidak menyebut ukuran. Daftar berat cuma berguna waktu orang sudah
  // memilih kopinya, dan itu terjadi di halaman produk; di grid ia memanjang
  // sampai delapan potong sehingga kartunya jadi tidak sama tinggi.
  function kartu(data, p) {
    const varian = varianDari(data, p.id);
    const diskon = varian.some(function (v) { return coretSah(v) !== null; });
    const habis = produkHabis(data, p);
    const asal = [p.origin, p.proses, p.roast].filter(Boolean).join(' · ');

    return '' +
      '<a class="kartu" href="/produk/' + esc(p.slug) + '/" data-cari="' +
        esc(kataCari(data, p)) + '">' +
        '<div class="foto">' +
          (habis ? '<span class="tanda habis">Habis</span>'
                 : diskon ? '<span class="tanda sale">Diskon</span>' : '') +
          gambarProduk(data, p, 400, '(max-width: 640px) 92vw, (max-width: 1100px) 46vw, 280px') +
        '</div>' +
        '<div class="isi">' +
          '<h3>' + esc(p.nama) + '</h3>' +
          (asal ? '<p class="asal">' + esc(asal) + '</p>' : '') +
          '<div class="harga"><b>' + rp(hargaTerendah(data, p)) + '</b><span class="plat">mulai dari</span></div>' +
          '<span class="lanjut">Lihat produk &rarr;</span>' +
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

  // Saringan kategori berupa tautan ke halaman tersendiri, bukan tombol yang
  // menyaring di browser: tiap kategori jadi alamat yang bisa dibagikan,
  // diindeks, dan dibuka tanpa JavaScript.
  function saringan(data, aktif) {
    const semua = '<a href="/shop/"' + (aktif ? '' : ' aria-current="page"') + '>Semua</a>';
    return '<nav class="saring">' + semua + kategoriDaftar(data).map(function (k) {
      return '<a href="/kategori/' + esc(k.slug) + '/"' +
        (aktif && aktif.id === k.id ? ' aria-current="page"' : '') + '>' + esc(k.nama) + '</a>';
    }).join('') + '</nav>';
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

  function tanyaFaq(data) {
    return seksiDari(data, 'faq', 'tanya').filter(function (s) { return s.judul && s.teks; });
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

    return '<div class="wrap"><article class="tulisan-halaman">' +
      '<span class="plat">Gemeos Coffee</span>' +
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

  // Video latar disimpan apa adanya, lengkap dengan ekstensinya -- tidak ada
  // varian ukuran seperti foto, karena browser tidak bisa mengecilkan video
  // sebelum mengunggahnya dan mengecilkannya di server berarti memasang
  // pekerjaan yang seluruh situs ini justru dibuat untuk tidak punya.
  function urlVideo(basisFoto, s) {
    return s && s.video_path ? basisFoto + '/' + s.video_path : '';
  }

  function tipeVideo(jalur) {
    const ekor = String(jalur || '').toLowerCase().split('.').pop();
    return ekor === 'webm' ? 'video/webm' : ekor === 'ogv' ? 'video/ogg' : 'video/mp4';
  }

  function gambarSeksi(data, s, lebar, sizes, alt) {
    const f = fotoSeksi(s);
    if (!f) return '';
    const set = srcsetFoto(data.basisFoto, f);
    return '<img src="' + esc(urlFoto(data.basisFoto, f, lebar)) + '"' +
      (set ? ' srcset="' + esc(set) + '"' : '') +
      (set && sizes ? ' sizes="' + esc(sizes) + '"' : '') +
      ' alt="' + esc(alt || '') + '" loading="lazy" decoding="async">';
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

  // Katalog lengkap. Dulu ini isi halaman depan; sekarang halaman depan punya
  // tugas lain -- memperkenalkan -- dan katalognya pindah ke /shop/ supaya
  // keduanya tidak saling memendekkan.
  function shop(data, kategoriAktif) {
    if (data.produk.length === 0) return kosongTotal();

    const daftar = kategoriAktif ? produkKategori(data, kategoriAktif.id) : data.produk;
    const judul = kategoriAktif ? 'Kopi ' + kategoriAktif.nama : 'Semua kopi yang kami sangrai';

    return '<div class="wrap">' +
      '<section id="katalog">' +
        // h1, bukan h2, walau bentuknya sama dengan kepala bagian di halaman
        // depan. Di sana h1 milik hero; di sini tidak ada hero, dan halaman
        // tanpa h1 tidak memberi tahu pembaca layar maupun mesin pencari
        // tentang apa isinya. Ukurannya disamakan lewat CSS.
        '<div class="kepala-bagian"><div><span class="plat">Katalog</span><h1>' + esc(judul) + '</h1></div></div>' +
        saringan(data, kategoriAktif) +
        // hidden sampai JavaScript menyalakannya: kotak cari yang tidak bisa
        // mencari lebih buruk daripada kotak yang tidak ada.
        '<div class="cari" hidden>' +
          '<input type="search" id="cari-produk" placeholder="Cari kopi, ukuran, atau catatan rasa" ' +
            'aria-label="Cari produk" autocomplete="off">' +
        '</div>' +
        '<p class="hitung plat" id="cari-hitung">' + daftar.length + ' produk</p>' +
        '<p class="plat cari-kosong" id="cari-kosong" hidden>Tidak ada kopi yang cocok.</p>' +
        '<div class="grid" id="grid-katalog">' +
          (daftar.length ? daftar.map(function (p) { return kartu(data, p); }).join('')
                         : '<p class="plat">Belum ada produk di kategori ini.</p>') +
        '</div>' +
      '</section>' +
    '</div>';
  }

  // Hero berlatar video.
  //
  // Videonya dipasang di belakang tulisan, bukan sebagai hiasan di sebelahnya:
  // itu satu-satunya susunan yang tidak berubah bentuk waktu layarnya berubah
  // dari monitor jadi HP tegak. `object-fit: cover` yang mengurus sisanya.
  //
  // Semua atributnya perlu, tidak satu pun hiasan:
  //   muted + playsinline  browser HP menolak memutar sendiri tanpa keduanya,
  //                        dan iOS akan membuka videonya jadi layar penuh
  //   preload="metadata"   yang diunduh lebih dulu cuma keterangannya; berkasnya
  //                        menyusul, dan sampai itu poster yang tampil
  //   poster               frame pertama sebagai gambar diam -- yang dilihat
  //                        pengunjung selama videonya belum termuat, dan yang
  //                        tetap tampil kalau videonya gagal atau ditolak
  //
  // Tanpa video, hero kembali jadi cokelat dengan garis kontur seperti semula.
  // Tidak ada animasi di sana: sebuah gerakan yang cuma "supaya bergerak" adalah
  // hal yang pertama membuat orang ingin menutup tab.
  function heroBeranda(data) {
    const s = seksiSatu(data, 'home', 'hero');
    const judul = (s && s.judul) || 'Kopi yang baru disangrai, bukan yang lama menunggu';
    const plat = (s && s.subjudul) || 'Roastery \u00b7 Gunung Puntang, Jawa Barat';
    const teks = s && s.teks;

    const video = urlVideo(data.basisFoto, s);
    const poster = s && s.foto_path
      ? urlFoto(data.basisFoto, { path: s.foto_path, lebar_tersedia: s.foto_lebar || [] }, 1600)
      : '';

    // Gambar diamnya digambar sebagai elemen sendiri, bukan cuma atribut
    // `poster`. Atribut itu hilang begitu videonya jalan, sementara elemen ini
    // tetap ada -- dan itulah yang tampil untuk orang yang perangkatnya minta
    // gerakan dikurangi, karena CSS bisa menyembunyikan videonya tapi tidak bisa
    // menghentikannya. Alamatnya sama persis dengan `poster`, jadi browser
    // mengunduhnya sekali.
    let latar = '';
    if (poster) latar += '<img class="hero-media hero-diam" src="' + esc(poster) + '" alt="" decoding="async">';
    if (video) {
      latar += '<video class="hero-media" autoplay muted loop playsinline preload="metadata"' +
        (poster ? ' poster="' + esc(poster) + '"' : '') + '>' +
        '<source src="' + esc(video) + '" type="' + tipeVideo(s.video_path) + '">' +
        '</video>';
    }

    return '<div class="hero' + (latar ? ' hero-bervideo' : '') + '">' +
        (latar ? '<div class="hero-latar" aria-hidden="true">' + latar + '</div>' : '') +
        '<div class="wrap">' +
          '<div class="hero-teks">' +
            '<span class="plat">' + esc(plat) + '</span>' +
            '<h1>' + esc(judul) + '</h1>' +
            (teks ? '<p>' + esc(teks) + '</p>' : '') +
            '<div class="aksi">' +
              (tombolSeksi(s, 'amber') || '<a class="tombol amber" href="/shop/">Lihat katalog</a>') +
              '<a class="tombol garis" href="/kontak/#marketplace">Toko marketplace kami</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  // Judul besar di kiri, daftar alasan di kanan. Judulnya blok tersendiri
  // (`home/eksklusif`) supaya bisa disunting, sementara daftarnya tetap
  // `home/alasan` yang sudah terisi -- menyalinnya ke blok baru berarti dua
  // tempat menyimpan tiga kalimat yang sama.
  //
  // Judul tanpa alasan tidak digambar, dan sebaliknya juga tidak: yang pertama
  // cuma tulisan menggantung, yang kedua daftar tanpa keterangan kenapa.
  function eksklusifBeranda(data) {
    const kepala = seksiSatu(data, 'home', 'eksklusif');
    const rows = seksiDari(data, 'home', 'alasan').filter(seksiTerisi);
    if (!seksiTerisi(kepala) || !rows.length) return alasanBeranda(data);

    return '<div class="wrap"><section class="eksklusif">' +
      '<div class="eksklusif-kepala">' +
        (kepala.subjudul ? '<span class="plat">' + esc(kepala.subjudul) + '</span>' : '') +
        '<h2>' + esc(kepala.judul || '') + '</h2>' +
        (kepala.teks ? '<p>' + esc(kepala.teks) + '</p>' : '') +
      '</div>' +
      '<div class="eksklusif-daftar">' +
        rows.map(function (s) {
          return '<article>' +
            '<div>' +
              '<h3>' + esc(s.judul || '') + '</h3>' +
              (s.teks ? '<p>' + esc(s.teks) + '</p>' : '') +
            '</div>' +
            tombolSeksi(s, 'amber') +
          '</article>';
        }).join('') +
      '</div>' +
    '</section></div>';
  }

  function alasanBeranda(data) {
    const rows = seksiDari(data, 'home', 'alasan').filter(seksiTerisi);
    if (!rows.length) return '';

    // Yang berfoto dan yang tidak sengaja dibedakan bentuknya. Satu kartu
    // berfoto di antara dua kartu polos terlihat seperti gambar yang gagal
    // dimuat; seluruh barisnya mengikuti apakah fotonya sudah ada atau belum.
    const berfoto = rows.some(function (s) { return s.foto_path; });
    if (!berfoto) {
      return '<div class="pita"><div class="wrap">' + rows.map(function (s) {
        return '<article><h3>' + esc(s.judul || '') + '</h3>' +
          (s.teks ? '<p>' + esc(s.teks) + '</p>' : '') + '</article>';
      }).join('') + '</div></div>';
    }

    return '<div class="wrap"><section class="alasan">' +
      rows.map(function (s) {
        return '<article>' +
          '<div class="alasan-foto">' +
            (gambarSeksi(data, s, 400, '(max-width: 700px) 92vw, 280px', s.judul || '') ||
             '<div class="biji" style="--tone:' + warnaBiji(s.judul || 'gemeos') + '"></div>') +
          '</div>' +
          '<h3>' + esc(s.judul || '') + '</h3>' +
          (s.teks ? '<p>' + esc(s.teks) + '</p>' : '') +
          tombolSeksi(s, 'garis') +
        '</article>';
      }).join('') +
    '</section></div>';
  }

  function ceritaBeranda(data) {
    const s = seksiSatu(data, 'home', 'cerita');
    if (!seksiTerisi(s)) return '';

    const gambar = gambarSeksi(data, s, 800, '(max-width: 900px) 92vw, 45vw', s.judul || '');
    return '<div class="wrap"><section class="cerita">' +
        (gambar ? '<div class="cerita-foto">' + gambar + '</div>' : '') +
        '<div class="cerita-teks">' +
          (s.subjudul ? '<span class="plat">' + esc(s.subjudul) + '</span>' : '') +
          (s.judul ? '<h2>' + esc(s.judul) + '</h2>' : '') +
          '<div class="tulisan">' + paragraf(s.teks) + '</div>' +
          tombolSeksi(s, 'garis') +
        '</div>' +
      '</section></div>';
  }

  function testimoniBeranda(data) {
    const rows = seksiDari(data, 'home', 'testimoni').filter(function (s) { return s.teks; });
    if (!rows.length) return '';

    return '<div class="wrap"><section>' +
      '<div class="kepala-bagian"><div><span class="plat">Kata pembeli</span>' +
        '<h2>Yang mereka bilang setelah menyeduhnya</h2></div></div>' +
      '<div class="testimoni">' + rows.map(function (s) {
        return '<figure>' +
          '<blockquote>' + esc(s.teks) + '</blockquote>' +
          (s.judul ? '<figcaption>' + esc(s.judul) +
            (s.subjudul ? ' <span class="plat">' + esc(s.subjudul) + '</span>' : '') +
            '</figcaption>' : '') +
        '</figure>';
      }).join('') + '</div>' +
    '</section></div>';
  }

  function lokasiBeranda(data) {
    const rows = seksiDari(data, 'home', 'lokasi').filter(seksiTerisi);
    if (!rows.length) return '';

    // Kolom teks di blok ini adalah alamat. Tanpa alamat, "Kunjungi / Tempat
    // kami" mengajak orang datang ke tempat yang tidak disebutkan -- pemilik
    // memilih tidak memajangnya dan mengarahkan pembeli ke WhatsApp saja.
    const adaAlamat = rows.some(function (s) { return !!s.teks; });

    return '<div class="wrap"><section>' +
      '<div class="kepala-bagian"><div><span class="plat">' + (adaAlamat ? 'Kunjungi' : 'Kontak') + '</span>' +
        '<h2>' + (adaAlamat ? 'Tempat kami' : 'Hubungi kami') + '</h2></div></div>' +
      '<div class="lokasi">' + rows.map(function (s) {
        return '<article>' +
          (s.judul ? '<h3>' + esc(s.judul) + '</h3>' : '') +
          (s.teks ? '<p>' + esc(s.teks) + '</p>' : '') +
          '<div class="aksi">' + tombolSeksi(s, 'garis') + tombolSeksi2(s, 'garis') + '</div>' +
        '</article>';
      }).join('') + '</div>' +
    '</section></div>';
  }

  // Spanduk gambar lebar di halaman depan: penghargaan, promo, pengumuman.
  //
  // Yang tanpa foto tidak digambar sama sekali. Spanduk adalah gambarnya --
  // tanpa itu tidak ada yang tersisa untuk ditampilkan, dan judulnya di sini
  // bukan tulisan yang tampak melainkan keterangan gambar.
  //
  // Keterangan itu wajib diisi dan bukan formalitas: seluruh isi spanduk
  // semacam ini berupa tulisan di dalam gambar, yang tidak bisa dibaca Google,
  // tidak bisa dibaca pembaca layar, dan tidak muncul sama sekali kalau
  // gambarnya gagal termuat. Tanpa keterangan, klaim yang paling ingin
  // diketahui orang justru satu-satunya yang tidak terbaca mesin.
  function spandukBeranda(data) {
    const baris = seksiDari(data, 'home', 'spanduk').filter(function (s) { return s.foto_path; });
    if (baris.length === 0) return '';

    // "penuh" di kolom subjudul membuat spanduk melebar sampai tepi layar.
    // Bukan bawaannya: gambar yang tulisannya rapat ke tepi -- dan spanduk
    // promosi hampir selalu begitu -- terlihat terlempar ke sudut layar lebar,
    // sementara sisa halaman ini berhenti di 1200 piksel. Yang mau memakainya
    // sebaiknya mengekspor ulang gambarnya dengan tulisan di tengah.
    return baris.map(function (s) {
      const penuh = String(s.subjudul || '').toLowerCase().indexOf('penuh') !== -1;
      const gambar = gambarSeksi(data, s, 1600,
        penuh ? '100vw' : '(max-width: 1240px) 92vw, 1200px', s.judul);
      const isi = s.tombol_url
        ? '<a class="spanduk-bingkai" href="' + esc(s.tombol_url) + '">' + gambar + '</a>'
        : '<div class="spanduk-bingkai">' + gambar + '</div>';
      return penuh
        ? '<section class="spanduk penuh">' + isi + '</section>'
        : '<div class="wrap"><section class="spanduk">' + isi + '</section></div>';
    }).join('');
  }

  // Spanduk bergulir berganti sendiri (diminta pemilik 24 Desember 2026):
  // posisi gulir berikutnya tiap kali jamnya berdetak. Dari spanduk terakhir
  // kembali ke awal -- barisan yang macet di ujung terlihat seperti rusak.
  // Posisinya dibulatkan ke spanduk utuh, supaya barisan yang baru dilepas
  // jari di tengah jalan tidak berhenti di antara dua gambar. null berarti
  // tidak ada yang bisa digeser: satu spanduk, atau barisannya belum terukur.
  function posisiSpandukBerikut(kiri, lebarIsi, lebarTampak, langkah) {
    const ujung = Math.max(0, lebarIsi - lebarTampak);
    if (ujung <= 1 || !(langkah > 0)) return null;
    if (kiri >= ujung - 1) return 0;
    return Math.min((Math.round(kiri / langkah) + 1) * langkah, ujung);
  }

  // Spanduk bergulir: beberapa gambar dalam satu barisan yang bisa digeser,
  // dengan panah kiri-kanan. Bagiannya terpisah dari spanduk tunggal di atas
  // karena keduanya menjawab hal berbeda -- yang satu satu pengumuman besar,
  // yang ini beberapa promo yang sama pentingnya.
  function spandukGeser(data) {
    const baris = seksiDari(data, 'home', 'spanduk-geser').filter(function (s) { return s.foto_path; });
    if (baris.length === 0) return '';

    const isi = baris.map(function (s) {
      const gambar = gambarSeksi(data, s, 1600, '(max-width: 1240px) 92vw, 1200px', s.judul);
      return s.tombol_url
        ? '<a class="spanduk-bingkai" href="' + esc(s.tombol_url) + '">' + gambar + '</a>'
        : '<div class="spanduk-bingkai">' + gambar + '</div>';
    }).join('');

    return '<div class="wrap"><section class="spanduk-geser">' +
      '<div class="geser">' +
        '<button class="geser-panah kiri" type="button" aria-label="Spanduk sebelumnya" hidden>' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6" fill="none" ' +
          'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</button>' +
        '<div class="geser-rel spanduk-rel" tabindex="0" role="group" ' +
          'aria-label="Spanduk promosi, geser mendatar">' + isi + '</div>' +
        '<button class="geser-panah kanan" type="button" aria-label="Spanduk berikutnya" hidden>' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6" fill="none" ' +
          'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</button>' +
      '</div>' +
    '</section></div>';
  }

  // Produk yang ditandai `sorot` di /admin. Selama belum ada satu pun yang
  // ditandai, delapan produk pertama yang tampil -- perilaku halaman depan
  // sebelum kolom itu ada. Bagian yang tiba-tiba kosong setelah pembaruan
  // terlihat seperti kerusakan, padahal cuma belum diisi.
  function produkSorot(data) {
    const pilihan = data.produk.filter(function (p) { return p.sorot; });
    return pilihan.length ? pilihan : data.produk.slice(0, 8);
  }

  // Barisan yang digeser mendatar, bukan grid. Panahnya tambahan, bukan
  // satu-satunya jalan: barisannya digulir dengan jari di ponsel, dengan roda
  // atau papan ketik di layar besar, dan tetap bisa digulir kalau JavaScript
  // gagal dimuat -- yang hilang cuma tombolnya.
  //
  // Panahnya dikirim dalam keadaan hidden dan baru dinyalakan JavaScript, dan
  // hanya kalau barisannya memang lebih lebar dari layarnya. Panah yang tidak
  // menggeser apa pun membuat orang mengira halamannya rusak.
  function sorotBeranda(data) {
    const daftar = produkSorot(data);

    return '<div class="wrap"><section id="katalog">' +
      '<div class="kepala-bagian"><div>' +
        '<h2>Produk terlaris</h2></div>' +
        '<a class="lanjut-bagian" href="/shop/">Semua produk &rarr;</a></div>' +
      '<div class="geser">' +
        '<button class="geser-panah kiri" type="button" aria-label="Geser ke kiri" hidden>' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6" fill="none" ' +
          'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</button>' +
        '<div class="geser-rel" id="sorot-rel" tabindex="0" role="group" ' +
          'aria-label="Pilihan kopi, geser mendatar">' +
          daftar.map(function (p) { return kartu(data, p); }).join('') +
        '</div>' +
        '<button class="geser-panah kanan" type="button" aria-label="Geser ke kanan" hidden>' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6" fill="none" ' +
          'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</button>' +
      '</div>' +
    '</section></div>';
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

  // Harga coret hanya berarti diskon kalau lebih tinggi dari harga jual. Admin
  // menolak yang tidak, tapi baris lama atau suntingan langsung di database
  // masih bisa membawanya -- dan Rp66.000 yang dicoret Rp50.000 sambil diberi
  // tanda "Diskon" terbaca seperti harga naik. Yang seperti itu dianggap kosong.
  function coretSah(v) {
    const coret = Number(v && v.harga_coret);
    return v && coret > Number(v.harga) ? coret : null;
  }

  // Harga besar saat halaman produk dibuka harus sama dengan yang akan ditagih
  // keranjang untuk pilihan yang sudah tertekan: ukuran pertama yang tersedia
  // dan gilingan pertama. Kalau gilingan itu "Biji" dan ukurannya Original,
  // yang dibayar harga Premium pasangannya -- dulu halaman tetap menyebut
  // harga Original sampai "Biji" diklik lagi, dan keranjang menagih lebih.
  // Markupnya sama persis dengan yang ditulis etalase.js saat pilihan diklik.
  function hargaAwal(daftarVarian, pertama, giling) {
    const premium = pertama && gilingBiji((giling || [])[0]) ? pasanganPremium(daftarVarian, pertama) : null;
    const coret = premium ? null : coretSah(pertama);
    return '<p class="harga-besar" id="harga-tampil">' +
      '<b>' + rp(premium ? premium.harga : (pertama ? pertama.harga : 0)) + '</b>' +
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
    if (!email) galat.email = 'Email wajib diisi -- ke sana konfirmasi dan nomor resi dikirim.';
    else if (!emailMasukAkal(email)) galat.email = 'Email ini sepertinya keliru.';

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
        catatan: ambil('catatan')
      }
    };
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
    const barisOngkir = o
      ? (o.gratis
          ? 'Ongkir ' + o.zona + ' ' + o.kg + ' kg: gratis'
          : 'Ongkir ' + o.zona + ' ' + o.kg + ' kg: ' + rp(o.ongkir))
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
      alamat.telepon,
      alamat.email,
      alamat.alamat,
      alamat.kota + ', ' + alamat.provinsi + ' ' + alamat.kode_pos
    ];

    if (alamat.catatan) bagian.push('', 'Catatan: ' + alamat.catatan);

    return bagian.join('\n');
  }

  // Pesan WhatsApp untuk satu keranjang. Sementara pembayaran di website belum
  // ada, ini yang menutup penjualan -- jadi isinya harus cukup untuk pemilik
  // menyiapkan pesanan tanpa bertanya balik: ukuran, gilingan, jumlah, harga.
  function pesanWhatsapp(ringkas, alamatToko) {
    const baris = ringkas.baris.map(function (b) {
      return '- ' + b.nama + ' ' + b.ukuran +
        (b.giling ? ' (' + b.giling + ')' : '') +
        (b.hargaBiji ? ' [biji utuh, harga Premium]' : '') +
        ' x' + b.qty + ' = ' + rp(b.subtotal);
    });
    return 'Halo Gemeos Coffee, saya mau pesan:\n\n' + baris.join('\n') +
      '\n\nTotal: ' + rp(ringkas.total) + ' (belum termasuk ongkir)' +
      (alamatToko ? '\n' + alamatToko : '');
  }

  // Kaki halaman keranjang. Pesanan ditutup di WhatsApp (pemilik, 2026-12-17):
  // tombol utamanya membuka chat berisi seluruh pesanan, dan ongkir disebut di
  // sana setelah pembeli mengirim alamat. Dulu tombol utamanya "Isi alamat
  // pengiriman" ke /checkout/ dan WhatsApp cuma tautan kecil di bawahnya, jadi
  // pembeli yang sudah memilih kopi masih disuruh mengisi formulir dulu.
  function kakiKeranjang(ringkas, waDasar) {
    const tujuan = waDasar
      ? waDasar + '?text=' + encodeURIComponent(pesanWhatsapp(ringkas))
      : '/kontak/';
    return '<div class="k-kaki">' +
      '<p class="k-total"><span>Total</span><b>' + rp(ringkas.total) + '</b></p>' +
      '<p class="plat">Belum termasuk ongkos kirim. Ongkirnya kami hitung di WhatsApp ' +
        'setelah kamu kirim alamat.</p>' +
      '<a class="tombol amber" href="' + esc(tujuan) + '"' +
        (waDasar ? ' target="_blank" rel="noopener"' : '') + '>Pesan lewat WhatsApp</a>' +
      '<a class="tombol garis" href="/shop/">Tambah kopi lain</a>' +
    '</div>';
  }

  // Sama seperti keranjang: dibangun kosong, diisi di peramban. Isinya keranjang
  // satu orang ditambah alamat yang sedang dia ketik, dan tidak satu pun dari
  // itu boleh ikut ke berkas HTML yang dikirim ke semua orang.
  function checkout(waDasar) {
    return '<div class="wrap"><section class="checkout">' +
      '<span class="plat">Checkout</span>' +
      '<h1>Alamat pengiriman</h1>' +
      '<div id="checkout-isi" data-wa="' + esc(waDasar || '') + '">' +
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
    return '<div class="wrap"><section class="keranjang">' +
      '<span class="plat">Keranjang</span>' +
      '<h1>Pesanan kamu</h1>' +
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

  // Halaman depan: memperkenalkan, lalu menunjukkan barangnya, lalu bercerita.
  // Urutannya bukan selera -- pengunjung dari tautan TikTok belum tentu tahu ini
  // siapa, dan yang mereka cari lebih dulu adalah kopinya, bukan riwayatnya.
  function beranda(data) {
    if (data.produk.length === 0 && !seksiTerisi(seksiSatu(data, 'home', 'hero'))) return kosongTotal();

    return heroBeranda(data) +
      spandukBeranda(data) +
      (data.produk.length ? sorotBeranda(data) : '') +
      eksklusifBeranda(data) +
      spandukGeser(data) +
      ceritaBeranda(data) +
      testimoniBeranda(data) +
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

  function keterangan(data, p) {
    const varian = varianDari(data, p.id);
    const baris = [
      ['Origin', p.origin], ['Proses', p.proses], ['Profil roast', p.roast],
      ['Ketinggian', p.altitude], ['Varietas', p.varietas], ['Catatan rasa', p.catatan_rasa],
      ['Ukuran', varian.map(function (v) { return v.label_ukuran; }).join(', ')],
      ['Pilihan gilingan', (p.opsi_giling || []).join(', ')]
    ].filter(function (b) { return b[1]; });

    let keluar = '';
    if (p.deskripsi) {
      keluar += '<section><h2>Tentang kopi ini</h2><div class="tulisan">' +
        p.deskripsi.split(/\n{2,}/).map(function (par) {
          return '<p>' + esc(par.trim()) + '</p>';
        }).join('') + '</div></section>';
    }
    if (baris.length) {
      keluar += '<section><h2>Informasi produk</h2><table><tbody>' +
        baris.map(function (b) {
          return '<tr><th>' + esc(b[0]) + '</th><td>' + esc(b[1]) + '</td></tr>';
        }).join('') + '</tbody></table></section>';
    }
    return keluar;
  }

  function produk(data, p) {
    // Satu produk bisa berada di beberapa kategori; remah dan label hanya muat
    // satu, jadi yang dipakai yang pertama menurut urutan pilihan pemilik.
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
      return '<button type="button" data-varian="' + v.id + '" data-harga="' + v.harga +
        '" data-coret="' + (coretSah(v) || '') + '" data-habis="' + varianHabis(v) +
        (pasanganPremium(varian, v) ? '" data-harga-biji="' + pasanganPremium(varian, v).harga : '') +
        '" aria-pressed="' + (v === pertama) + '"' + (varianHabis(v) ? ' disabled' : '') + '>' +
        esc(v.label_ukuran) + '</button>';
    }).join('');

    const giling = p.opsi_giling || [];
    const opsiGiling = giling.map(function (g, i) {
      return '<button type="button" aria-pressed="' + (i === 0) + '">' + esc(g) + '</button>';
    }).join('');

    const lain = data.produk.filter(function (x) { return x.id !== p.id; }).slice(0, 4);

    return '' +
      '<div class="wrap">' +
        '<nav class="remah plat"><a href="/">Beranda</a> / ' +
          (utama ? '<a href="/kategori/' + esc(utama.slug) + '/">' + esc(utama.nama) + '</a> / ' : '') +
          esc(p.nama) + '</nav>' +
        '<div class="produk-atas">' +
          '<div class="galeri">' +
            '<div class="galeri-utama" id="galeri-utama">' +
              (habis ? '<span class="tanda habis">Habis</span>' : '') +
              gambarProduk(data, p, 800, '(max-width: 900px) 92vw, 45vw', true) +
            '</div>' +
            kecil +
          '</div>' +
          '<div class="beli">' +
            '<div>' +
              (utama ? '<span class="plat">' + esc(utama.nama) + '</span>' : '') +
              '<h1>' + esc(p.nama) + '</h1>' +
            '</div>' +
            hargaAwal(varian, pertama, giling) +
            (p.ringkas ? '<p class="catatan-beli">' + esc(p.ringkas) + '</p>' : '') +
            (varian.length
              ? '<div class="pilihan"><span class="plat">Ukuran</span><div class="opsi" id="opsi-ukuran">' + opsiUkuran + '</div></div>'
              : '') +
            (giling.length
              ? '<div class="pilihan"><span class="plat">Pilihan gilingan</span><div class="opsi" id="opsi-giling">' + opsiGiling + '</div></div>'
              : '') +
            (habis
              ? '<button class="tombol mati" type="button" disabled>Stok habis</button>'
              : '<button class="tombol amber" type="button" id="tambah-keranjang" ' +
                  'data-produk="' + p.id + '">Tambah ke keranjang</button>' +
                '<p class="tambah-kabar" id="tambah-kabar" role="status" hidden></p>' +
                // Marketplace tetap ditawarkan sebagai jalan kedua, tapi ikut
                // hilang waktu stoknya habis. Menawarkan tombol beli di halaman
                // yang baru saja mengatakan habis membatalkan keterangan itu.
                '<div class="marketplace-beli"><span class="plat">Juga tersedia di</span>' +
                  '<div class="marketplace-tombol">' + tombolMarketplace('tombol garis kecil') + '</div></div>') +
            '<p class="catatan-beli">Belanja di sini dikonfirmasi lewat WhatsApp. Pembayaran langsung di ' +
              'website sedang disiapkan.</p>' +
            '<dl class="meta">' +
              '<div><dt>Ketersediaan</dt><dd id="stok-tampil">' +
                (habis ? '<span class="habis-teks">Habis</span>' : '<span class="siap-teks">Siap dikirim</span>') +
              '</dd></div>' +
              (p.origin ? '<div><dt>Origin</dt><dd>' + esc(p.origin) + '</dd></div>' : '') +
            '</dl>' +
          '</div>' +
        '</div>' +
        keterangan(data, p) +
        (lain.length
          ? '<section><div class="kepala-bagian"><div><span class="plat">Mungkin cocok juga</span><h2>Produk lain</h2></div></div>' +
            '<div class="grid">' + lain.map(function (x) { return kartu(data, x); }).join('') + '</div></section>'
          : '') +
      '</div>';
  }

  const API = {
    esc: esc, rp: rp, slugKategori: slugKategori, ringkasan: ringkasan,
    urlFoto: urlFoto, srcsetFoto: srcsetFoto, urlVideo: urlVideo, tipeVideo: tipeVideo,
    varianDari: varianDari, fotoDari: fotoDari,
    produkHabis: produkHabis, hargaTerendah: hargaTerendah,
    kategoriDaftar: kategoriDaftar, produkKategori: produkKategori,
    kataCari: kataCari, produkSorot: produkSorot,
    ringkasKeranjang: ringkasKeranjang, pesanWhatsapp: pesanWhatsapp, kakiKeranjang: kakiKeranjang,
    zonaUntuk: zonaUntuk, beratKeranjang: beratKeranjang, hitungOngkir: hitungOngkir,
    normalTelepon: normalTelepon, periksaAlamat: periksaAlamat,
    ringkasPesanan: ringkasPesanan, pesanCheckout: pesanCheckout,
    keranjang: keranjang, checkout: checkout, tidakDitemukan: tidakDitemukan,
    kategoriProduk: kategoriProduk,
    seksiDari: seksiDari, seksiSatu: seksiSatu, seksiTerisi: seksiTerisi,
    beranda: beranda, shop: shop, tentang: tentang, produk: produk,
    spandukBeranda: spandukBeranda, spandukGeser: spandukGeser,
    eksklusifBeranda: eksklusifBeranda,
    MARKETPLACE: MARKETPLACE,
    saringAktif: saringAktif,
    posisiSpandukBerikut: posisiSpandukBerikut,
    faq: faq,
    faqJsonld: faqJsonld,
    MARKETPLACES: MARKETPLACES
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else akar.RENDER = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
