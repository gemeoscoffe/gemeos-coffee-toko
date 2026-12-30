/**
 * Yang tersisa untuk browser: memilih ukuran dan mengganti foto.
 *
 * Seluruh isi halaman sudah jadi sebelum dikirim (lihat build.js), jadi berkas
 * ini tidak mengambil data, tidak merakit halaman, dan tidak mengatur alamat.
 * Kalau gagal dimuat sekali pun, katalog tetap terbaca dan produk tetap bisa
 * dibeli -- yang hilang cuma kenyamanan mengganti ukuran tanpa memuat ulang.
 */

(function () {
  'use strict';

  function rp(n) {
    return 'Rp' + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  // Menandai satu tombol terpilih dalam satu kelompok. Dipakai ukuran, gilingan
  // dan galeri, karena ketiganya perilakunya sama persis.
  function pilihSatu(kotak, tombol) {
    kotak.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b === tombol));
    });
  }

  const opsiUkuran = document.getElementById('opsi-ukuran');
  let jumlahBeli = 1;
  if (opsiUkuran) {
    const hargaTampil = document.getElementById('harga-tampil');
    const stokTampil = document.getElementById('stok-tampil');

    // Harga dan status dibawa di atribut tombolnya sendiri, jadi tidak perlu
    // bertanya ke server hanya untuk mengganti ukuran. Ukuran Original yang
    // dipesan biji memakai harga Premium pasangannya (data-harga-biji) --
    // aturannya di render.js, pasanganPremium().
    window.perbaruiHargaProduk = function () {
      const b = opsiUkuran.querySelector('button[aria-pressed="true"]');
      if (!b) return;
      const gEl = document.querySelector('#opsi-giling button[aria-pressed="true"]');
      const biji = !!(gEl && /^\s*biji/i.test(gEl.textContent) && b.dataset.hargaBiji);
      const coret = biji ? b.dataset.coretBiji : b.dataset.coret;
      hargaTampil.innerHTML = '<b>' + rp(biji ? b.dataset.hargaBiji : b.dataset.harga) + '</b>' +
        (coret ? '<s>' + rp(coret) + '</s>' : '') +
        (biji ? '<span class="plat">Biji utuh &middot; harga Premium</span>' : '');

      // Kartu "Atur pembelian" mengulang pilihan yang sama. Subtotalnya memakai
      // harga yang sama persis dengan harga besar di atas.
      const varian = document.getElementById('atur-varian');
      const subtotal = document.getElementById('atur-subtotal');
      const jumlah = document.getElementById('atur-jumlah');
      const kurang = document.getElementById('atur-kurang');
      if (varian) varian.textContent = [b.textContent.trim(), gEl && gEl.textContent.trim()].filter(Boolean).join(', ');
      if (subtotal) subtotal.textContent = rp(Number(biji ? b.dataset.hargaBiji : b.dataset.harga) * jumlahBeli);
      if (jumlah) jumlah.textContent = jumlahBeli;
      if (kurang) kurang.disabled = jumlahBeli <= 1;
    };

    [['atur-kurang', -1], ['atur-tambah', 1]].forEach(function (x) {
      const tombol = document.getElementById(x[0]);
      if (tombol) tombol.addEventListener('click', function () {
        jumlahBeli = Math.min(99, Math.max(1, jumlahBeli + x[1]));
        window.perbaruiHargaProduk();
      });
    });

    opsiUkuran.addEventListener('click', function (e) {
      const b = e.target.closest('button[data-varian]');
      if (!b || b.disabled) return;
      pilihSatu(this, b);
      window.perbaruiHargaProduk();

      if (stokTampil) {
        stokTampil.innerHTML = b.dataset.habis === 'true'
          ? '<span class="habis-teks">Habis</span>'
          : '<span class="siap-teks">Siap dikirim</span>';
      }
    });
  }

  const opsiGiling = document.getElementById('opsi-giling');
  if (opsiGiling) {
    opsiGiling.addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      pilihSatu(this, b);
      if (window.perbaruiHargaProduk) window.perbaruiHargaProduk();
    });
  }

  const galeriKecil = document.getElementById('galeri-kecil');
  if (galeriKecil) {
    const utama = document.getElementById('galeri-utama');
    galeriKecil.addEventListener('click', function (e) {
      const b = e.target.closest('button[data-foto]');
      if (!b) return;
      pilihSatu(this, b);
      const kecil = b.querySelector('img');
      const besar = utama.querySelector('img');
      // Kalau produknya belum berfoto, yang ada di kotak utama bukan gambar
      // melainkan biji gambaran -- tidak ada yang perlu ditukar.
      if (!kecil || !besar) return;
      // Jempolnya memuat berkas kecil; kotak utama harus mendapat yang besar,
      // alamatnya dibawa di data-besar. srcset dikosongkan supaya browser tidak
      // kembali memilih dari daftar foto sebelumnya.
      besar.removeAttribute('srcset');
      besar.src = kecil.dataset.besar || kecil.src;
      besar.alt = kecil.alt;
    });
  }
  // Pengalih tema. Yang memasang tema saat halaman dibuka bukan berkas ini
  // melainkan skrip pendek di <head> (lihat build.js) -- kalau ditunda sampai
  // sini, layar sempat berkedip putih dulu. Yang dikerjakan di sini hanya
  // menanggapi klik.
  const tombolTema = document.querySelector('.tema');
  if (tombolTema) {
    const akar = document.documentElement;

    // Bawaannya terang untuk semua orang; gelap hanya kalau pernah dipilih.
    function temaSekarang() { return akar.dataset.tema === 'gelap' ? 'gelap' : 'terang'; }

    tombolTema.addEventListener('click', function () {
      const baru = temaSekarang() === 'gelap' ? 'terang' : 'gelap';
      akar.dataset.tema = baru;
      // Peramban yang melarang penyimpanan tidak boleh membatalkan pergantian
      // temanya; yang hilang cuma ingatannya di kunjungan berikutnya.
      try { localStorage.setItem('tema', baru); } catch (e) {}
    });

  }
  // Pencarian, saringan, dan urutan katalog. Terjadi seluruhnya di peramban atas
  // kartu yang memang sudah ada di halaman -- tidak ada indeks, tidak ada
  // permintaan ke server, dan hasilnya berubah selagi diketik.
  //
  // Kotak carinya ada di kepala tiap halaman dan formulirnya menuju /shop/. Di
  // halaman yang memuat katalog, formulir itu tidak perlu dikirim: hasilnya
  // sudah tampak. Di halaman lain ia jalan seperti formulir biasa, dan tetap
  // jalan kalau berkas ini gagal dimuat.
  const kotakCari = document.getElementById('cari-produk');
  const gridKatalog = document.getElementById('grid-katalog');
  if (kotakCari && gridKatalog) {
    const kartu = Array.prototype.slice.call(gridKatalog.querySelectorAll('.kartu'));
    const hitung = document.getElementById('cari-hitung');
    const kosong = document.getElementById('cari-kosong');
    const urut = document.getElementById('urut');
    let rentang = null;

    const hargaKartu = function (k) {
      return (k.dataset.harga || '').split(' ').filter(Boolean).map(Number);
    };

    function saring() {
      // Dipecah per spasi supaya "puntang 1 kg" tetap ketemu walau kedua kata
      // itu tidak pernah bersebelahan di teks kartunya.
      const kata = kotakCari.value.toLowerCase().split(/\s+/).filter(Boolean);
      let tampil = 0;

      kartu.forEach(function (k) {
        const teks = k.dataset.cari || '';
        const cocok = kata.every(function (x) { return teks.indexOf(x) !== -1; }) &&
          (!rentang || hargaKartu(k).some(function (h) { return h >= rentang.min && h <= rentang.maks; }));
        k.hidden = !cocok;
        if (cocok) tampil++;
      });

      if (hitung) hitung.innerHTML = '<b>' + tampil + '</b> produk ditemukan';
      if (kosong) kosong.hidden = tampil > 0;
    }

    kotakCari.addEventListener('input', function () {
      saring();
      // Pencarian ikut ke alamat supaya hasilnya bisa dibagikan dan tidak
      // hilang waktu halaman dimuat ulang. replaceState, bukan pushState: tiap
      // huruf yang diketik tidak pantas jadi satu langkah di tombol Kembali.
      const url = new URL(window.location.href);
      if (kotakCari.value) url.searchParams.set('q', kotakCari.value);
      else url.searchParams.delete('q');
      history.replaceState(null, '', url);
    });
    kotakCari.form.addEventListener('submit', function (e) {
      // Halaman kategori cuma memuat isi kategorinya. Enter di sana mencari ke
      // seluruh katalog, bukan mengulang hasil yang sudah tampak.
      if (window.location.pathname === '/shop/') { e.preventDefault(); kotakCari.blur(); }
    });

    document.querySelectorAll('.sar input[name="harga"]').forEach(function (r) {
      // Radio tidak bisa dilepas dengan diklik lagi, padahal itu yang dicoba
      // orang untuk membatalkannya.
      r.addEventListener('click', function () {
        const sama = rentang && rentang.min === Number(r.dataset.min);
        r.checked = !sama;
        rentang = sama ? null : { min: Number(r.dataset.min), maks: r.dataset.maks ? Number(r.dataset.maks) : Infinity };
        saring();
      });
    });

    if (urut && kartu.length > 1) {
      let arah = 0;
      urut.hidden = false;
      urut.addEventListener('click', function (e) {
        const b = e.target.closest('button[data-urut]');
        if (!b) return;
        // Harga bolak-balik: termurah dulu, lalu termahal.
        arah = b.dataset.urut === 'harga' ? (arah === 1 ? -1 : 1) : 0;
        urut.querySelector('.urut-arah').textContent = arah === 1 ? '↑' : arah === -1 ? '↓' : '↕';
        pilihSatu(urut, b);
        const min = function (k) { return Math.min.apply(null, hargaKartu(k).concat(Infinity)); };
        const hasil = kartu.slice();
        if (arah) hasil.sort(function (x, y) { return (min(x) - min(y)) * arah; });
        else if (b.dataset.urut === 'baru') hasil.sort(function (x, y) { return Number(y.dataset.id) - Number(x.dataset.id); });
        hasil.forEach(function (k) { gridKatalog.appendChild(k); });
      });
    }

    const awal = new URL(window.location.href).searchParams.get('q');
    if (awal) { kotakCari.value = awal; saring(); }
  }

  // Cari dengan suara. Hanya muncul di peramban yang memang punya pengenal
  // suara; tombol mikrofon yang tidak mendengar lebih buruk daripada tidak ada.
  const tombolSuara = document.getElementById('cari-suara');
  const Pengenal = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (tombolSuara && kotakCari && Pengenal) {
    tombolSuara.hidden = false;
    let dengar = null;
    tombolSuara.addEventListener('click', function () {
      if (dengar) { dengar.stop(); return; }
      dengar = new Pengenal();
      dengar.lang = 'id-ID';
      dengar.onresult = function (e) {
        kotakCari.value = e.results[0][0].transcript.replace(/[.?!]+$/, '');
        if (gridKatalog) kotakCari.dispatchEvent(new Event('input'));
        else kotakCari.form.submit();
      };
      dengar.onend = function () { dengar = null; tombolSuara.classList.remove('dengar'); };
      dengar.onerror = dengar.onend;
      tombolSuara.classList.add('dengar');
      dengar.start();
    });
  }

  // Panah untuk setiap barisan yang bisa digeser: barisan produk di halaman
  // depan, dan spanduk bergulir di bawahnya. Dicari lewat kelas, bukan lewat
  // id, supaya bagian ketiga nanti tidak perlu menambah kode di sini lagi.
  //
  // Barisannya sudah bisa digulir tanpa berkas ini -- dengan jari, roda, atau
  // papan ketik. Yang ditambahkan cuma dua tombol, dan tombolnya baru muncul
  // kalau barisannya memang lebih lebar dari layar. Panah yang tidak menggeser
  // apa pun membuat orang mengira halamannya rusak.
  document.querySelectorAll('.geser').forEach(function (kotak) {
    const rel = kotak.querySelector('.geser-rel');
    const kiri = kotak.querySelector('.geser-panah.kiri');
    const kanan = kotak.querySelector('.geser-panah.kanan');
    if (!rel || !kiri || !kanan) return;

    // Sisa geser yang lebih kecil dari ini dianggap tidak ada. Barisan yang
    // hampir muat masih bisa digeser beberapa piksel, dan panah yang cuma
    // menggeser sejumput itu terasa rusak, bukan terasa berfungsi.
    const AMBANG_GESER = 48;

    // Satu langkah = satu isi barisan, diukur dari yang benar-benar ada supaya
    // tidak perlu menebak lebarnya di tiap ukuran layar.
    function langkah() {
      const anak = rel.firstElementChild;
      if (!anak) return rel.clientWidth;
      const jarak = parseFloat(getComputedStyle(rel).columnGap) || 0;
      return anak.getBoundingClientRect().width + jarak;
    }

    function perbarui() {
      const bisaGeser = rel.scrollWidth - rel.clientWidth > AMBANG_GESER;
      kiri.hidden = kanan.hidden = !bisaGeser;
      if (!bisaGeser) return;
      // Satu piksel toleransi: lebar hasil hitungan peramban jarang bulat, dan
      // tanpa itu panah kanan tidak pernah mati di ujung.
      kiri.disabled = rel.scrollLeft <= 1;
      kanan.disabled = rel.scrollLeft >= rel.scrollWidth - rel.clientWidth - 1;
    }

    kiri.addEventListener('click', function () { rel.scrollLeft -= langkah(); });
    kanan.addEventListener('click', function () { rel.scrollLeft += langkah(); });
    rel.addEventListener('scroll', perbarui, { passive: true });
    window.addEventListener('resize', perbarui, { passive: true });

    // Gambar di dalamnya dimuat malas, jadi scrollWidth masih bisa bertambah
    // setelah halaman selesai dibaca; tanpa pemeriksaan ulang ini panahnya
    // kadang tidak pernah muncul di sambungan yang lambat.
    window.addEventListener('load', perbarui);
    perbarui();
  });

  // Titik di sudut spanduk: satu per perhentian. Dihitung dari barisannya, bukan
  // dari jumlah gambar, supaya tetap benar kalau nanti tampil lebih dari satu.
  function pasangTitik(kotak, rel, langkah) {
    const wadah = document.createElement('div');
    wadah.className = 'titik';
    kotak.appendChild(wadah);
    let jumlah = -1;

    function gambar() {
      const l = langkah();
      const n = l > 0 ? Math.round((rel.scrollWidth - rel.clientWidth) / l) + 1 : 1;
      if (n !== jumlah) {
        jumlah = n;
        wadah.innerHTML = n < 2 ? '' : Array.from({ length: n }, function (_, i) {
          return '<button type="button" aria-label="Spanduk ' + (i + 1) + '"></button>';
        }).join('');
      }
      const kini = l > 0 ? Math.min(n - 1, Math.round(rel.scrollLeft / l)) : 0;
      Array.prototype.forEach.call(wadah.children, function (b, i) { b.setAttribute('aria-current', String(i === kini)); });
    }

    wadah.addEventListener('click', function (e) {
      const i = Array.prototype.indexOf.call(wadah.children, e.target);
      if (i !== -1) rel.scrollTo({ left: i * langkah(), behavior: 'smooth' });
    });
    rel.addEventListener('scroll', gambar, { passive: true });
    window.addEventListener('resize', gambar, { passive: true });
    gambar();
  }

  // Spanduk bergulir berganti sendiri tiap beberapa detik (diminta pemilik
  // 24 Desember 2026). Hanya barisan spanduk -- barisan produk tetap diam,
  // karena produk yang bergerak sendiri waktu sedang dibaca itu mengganggu.
  //
  // Jamnya berhenti selama pembeli memegang barisannya: kursor di atasnya,
  // fokus papan ketik di dalamnya, atau tab yang sedang tidak dilihat. Setiap
  // sentuhan, geseran, atau klik panah memulai hitungannya dari awal lagi,
  // supaya spanduk tidak melompat tepat setelah digeser sendiri. Pembeli yang
  // memilih "kurangi gerakan" di perangkatnya tidak mendapat pergantian
  // otomatis sama sekali.
  // Bentuk gambarnya baru diketahui setelah termuat -- database hanya menyimpan
  // lebarnya. Yang tidak cocok dipotong ditampilkan utuh, dan sisa kotaknya
  // diisi gambar yang sama yang diburamkan.
  if (typeof RENDER !== 'undefined') {
    document.querySelectorAll('.spanduk-geser .slide:not(.slide-hero) > img').forEach(function (img) {
      function periksa() {
        const utuh = RENDER.spandukUtuh(img.naturalWidth, img.naturalHeight);
        img.parentNode.classList.toggle('utuh', utuh);
        if (utuh) img.parentNode.style.setProperty('--foto', 'url("' + img.currentSrc + '")');
      }
      img.addEventListener('load', periksa);
      if (img.complete) periksa();
    });
  }

  // Spanduk di luar layar baru diambil saat digeser ke sana, dan selama itu
  // kotaknya hitam. Begitu halamannya selesai dimuat, sisanya diambil lebih
  // dulu: tidak memperlambat halaman, dan siap sebelum gilirannya tampil.
  window.addEventListener('load', function () {
    document.querySelectorAll('.spanduk-geser img[loading="lazy"]').forEach(function (img) { img.loading = 'eager'; });
  });

  const JEDA_SPANDUK = 6000;
  const kurangiGerak = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.geser.spanduk-geser').forEach(function (kotak) {
    const rel = kotak.querySelector('.geser-rel');
    // Aturan gesernya tinggal di render.js supaya teruji, dan build.js memuat
    // berkas itu di halaman depan khusus untuk barisan ini. Tanpa RENDER jamnya
    // tidak dipasang sama sekali -- bukan dipasang lalu gagal di detak pertama.
    if (!rel || rel.children.length < 2 || kurangiGerak || typeof RENDER === 'undefined') return;

    let dipegang = false;
    let jam = null;
    pasangTitik(kotak, rel, langkah);

    function langkah() {
      const anak = rel.firstElementChild;
      const jarak = parseFloat(getComputedStyle(rel).columnGap) || 0;
      return anak ? anak.getBoundingClientRect().width + jarak : rel.clientWidth;
    }

    function ganti() {
      if (dipegang || document.hidden) return;
      const tujuan = RENDER.posisiSpandukBerikut(rel.scrollLeft, rel.scrollWidth, rel.clientWidth, langkah());
      if (tujuan !== null) rel.scrollTo({ left: tujuan, behavior: 'smooth' });
    }

    function mulaiLagi() {
      clearTimeout(jam);
      jam = setTimeout(function () { ganti(); mulaiLagi(); }, JEDA_SPANDUK);
    }

    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (nama) {
      kotak.addEventListener(nama, mulaiLagi, { passive: true });
    });
    // Hanya kursor sungguhan dan fokus papan ketik yang dihitung memegang. HP
    // juga mengirim mouseenter tiap kali layarnya diketuk, dan tombol panah yang
    // diketuk tetap memegang fokus -- dua-duanya akan menghentikan barisannya
    // sampai pembeli kebetulan mengetuk tempat lain.
    kotak.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') dipegang = true; });
    kotak.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') { dipegang = false; mulaiLagi(); }
    });
    kotak.addEventListener('focusin', function (e) {
      if (e.target.matches && e.target.matches(':focus-visible')) dipegang = true;
    });
    kotak.addEventListener('focusout', function () { dipegang = false; mulaiLagi(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) mulaiLagi(); });
    mulaiLagi();
  });

  // -- Kenapa Gemeos ----------------------------------------------------------
  //
  // Satu butir terbuka, satu gambar di panggung. Pemicunya dua: daftar di layar
  // lebar dan deretan chip di HP. Keduanya selalu disamakan, supaya layar yang
  // diputar tidak memperlihatkan pilihan yang berbeda.
  document.querySelectorAll('.kg').forEach(function (kotak) {
    const panel = kotak.querySelectorAll('.kg-panel');
    const butir = kotak.querySelectorAll('.kg-butir');
    kotak.addEventListener('click', function (e) {
      const b = e.target.closest('button[data-ke]');
      if (!b) return;
      const ke = Number(b.dataset.ke);
      panel.forEach(function (x, i) { x.classList.toggle('aktif', i === ke); });
      butir.forEach(function (x, i) {
        x.classList.toggle('aktif', i === ke);
        x.querySelector('button').setAttribute('aria-expanded', String(i === ke));
      });
      kotak.querySelectorAll('.kg-chip button').forEach(function (x, i) { x.setAttribute('aria-pressed', String(i === ke)); });
    });
  });

  // Chip kategori di halaman depan menyaring di tempat. Tautannya tetap tautan:
  // dibuka di tab baru, disalin, atau diklik tanpa JavaScript, ia menuju
  // halaman kategorinya.
  const chipKategori = document.getElementById('chip-kategori');
  const gridBeranda = document.getElementById('grid-beranda');
  if (chipKategori && gridBeranda) {
    chipKategori.addEventListener('click', function (e) {
      const a = e.target.closest('a[data-slug]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      chipKategori.querySelectorAll('a').forEach(function (x) {
        if (x === a) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current');
      });
      gridBeranda.querySelectorAll('.kartu').forEach(function (k) {
        k.hidden = !!a.dataset.slug && (k.dataset.kategori || '').split(' ').indexOf(a.dataset.slug) === -1;
      });
    });
  }

  // Menu kategori menutup sendiri kalau diklik di luarnya atau ditekan Escape.
  const menuKategori = document.querySelector('.menu-kategori');
  if (menuKategori) {
    document.addEventListener('click', function (e) { if (!menuKategori.contains(e.target)) menuKategori.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menuKategori.open = false; });
  }

  // Kolom kaki halaman dikirim terbuka -- di layar lebar memang harus begitu --
  // dan dilipat di HP, tempat lima kolom tautan bertumpuk jadi gulungan panjang.
  if (window.matchMedia('(max-width: 760px)').matches) {
    document.querySelectorAll('.kaki-kolom').forEach(function (k) { k.open = false; });
  }

  // ---------------------------------------------------------------------------
  // Keranjang
  // ---------------------------------------------------------------------------
  //
  // Isinya tinggal di localStorage peramban pembeli, bukan di server. Tidak ada
  // akun, tidak ada sesi, dan tidak ada data pribadi yang berpindah sebelum
  // pembeli benar-benar memesan.
  //
  // Yang disimpan hanya id varian, jumlah, dan pilihan gilingan. Nama dan harga
  // dibaca ulang dari /katalog.json setiap kali keranjang dibuka -- keranjang
  // bisa mengendap seminggu, dan harga yang ikut tersimpan akan tetap terpampang
  // setelah harganya naik.

  const KUNCI_KERANJANG = 'keranjang';

  function bacaKeranjang() {
    try {
      const isi = JSON.parse(localStorage.getItem(KUNCI_KERANJANG) || '[]');
      return Array.isArray(isi) ? isi.filter(function (x) { return x && x.v; }) : [];
    } catch (e) {
      // Isi yang rusak lebih baik dianggap kosong daripada menggagalkan seluruh
      // halaman. Yang hilang keranjangnya, bukan tokonya.
      return [];
    }
  }

  function tulisKeranjang(isi) {
    try { localStorage.setItem(KUNCI_KERANJANG, JSON.stringify(isi)); } catch (e) {}
    perbaruiJumlahKeranjang();
  }

  function perbaruiJumlahKeranjang() {
    const el = document.getElementById('jumlah-keranjang');
    if (!el) return;
    const n = bacaKeranjang().reduce(function (t, x) { return t + (Number(x.q) || 0); }, 0);
    el.textContent = n;
    el.hidden = n === 0;
    // Menu bawah di HP punya lencananya sendiri.
    document.querySelectorAll('.menu-bawah [data-jumlah-keranjang]').forEach(function (x) {
      x.textContent = n;
      x.hidden = n === 0;
    });
  }

  perbaruiJumlahKeranjang();

  // Keranjang dibuka di dua tab sekaligus bukan hal aneh. Tanpa ini, tab yang
  // satu terus memperlihatkan jumlah yang sudah tidak benar.
  window.addEventListener('storage', function (e) {
    if (e.key === KUNCI_KERANJANG) perbaruiJumlahKeranjang();
  });

  // -- Tombol tambah di halaman produk ----------------------------------------

  const tombolTambah = document.getElementById('tambah-keranjang');
  if (tombolTambah) {
    const masukkan = function (langsung) {
      const opsiUkuranEl = document.getElementById('opsi-ukuran');
      const terpilih = opsiUkuranEl && opsiUkuranEl.querySelector('button[aria-pressed="true"]');
      if (!terpilih) return false;

      const opsiGilingEl = document.getElementById('opsi-giling');
      const gilingEl = opsiGilingEl && opsiGilingEl.querySelector('button[aria-pressed="true"]');
      const giling = gilingEl ? gilingEl.textContent.trim() : null;
      const varianId = Number(terpilih.dataset.varian);

      const isi = bacaKeranjang();
      // Ukuran yang sama dengan gilingan yang sama adalah baris yang sama.
      // Gilingan berbeda bukan -- keduanya harus dikemas terpisah.
      const ada = isi.find(function (x) { return x.v === varianId && (x.g || null) === giling; });
      if (ada) ada.q = langsung ? Math.max(Number(ada.q) || 1, jumlahBeli) : (Number(ada.q) || 1) + jumlahBeli;
      else isi.push({ v: varianId, q: jumlahBeli, g: giling });
      tulisKeranjang(isi);
      return true;
    };

    tombolTambah.addEventListener('click', function () {
      if (!masukkan()) return;
      const kabar = document.getElementById('tambah-kabar');
      if (kabar) {
        kabar.hidden = false;
        kabar.innerHTML = jumlahBeli + ' bungkus ditambahkan. <a href="/keranjang/">Lihat keranjang</a>';
      }
    });

    // Beli Langsung memasukkan pilihan ini lalu membuka keranjang, tempat
    // pesanannya dikirim ke WhatsApp. Isi keranjang yang sudah ada tidak
    // dibuang: pembeli yang menekannya setelah memilih dua kopi lain tidak
    // sedang membatalkan dua kopi itu. Pilihan yang sama tidak ditambah lagi --
    // orang yang baru menekan + Keranjang ingin melanjutkan, bukan membeli dua
    // kali lipat.
    const beliLangsung = document.getElementById('beli-langsung');
    if (beliLangsung) beliLangsung.addEventListener('click', function () {
      if (masukkan(true)) window.location.href = '/keranjang/';
    });
  }

  // -- Halaman keranjang ------------------------------------------------------

  const kotakKeranjang = document.getElementById('keranjang-isi');
  if (kotakKeranjang) {
    let KATALOG = null;

    async function gambarKeranjang() {
      const isi = bacaKeranjang();

      if (isi.length === 0) {
        kotakKeranjang.innerHTML =
          '<p class="plat">Keranjangmu masih kosong.</p>' +
          '<p><a class="tombol amber" href="/shop/">Lihat katalog</a></p>';
        return;
      }

      if (!KATALOG) {
        try {
          const res = await fetch('/katalog.json', { cache: 'no-cache' });
          if (!res.ok) throw new Error(String(res.status));
          KATALOG = await res.json();
        } catch (e) {
          // Katalog gagal dibaca bukan alasan mengosongkan keranjang orang.
          kotakKeranjang.innerHTML =
            '<p class="plat">Katalog gagal dimuat, jadi harga belum bisa ditampilkan. ' +
            'Keranjangmu masih tersimpan &mdash; coba muat ulang halaman ini.</p>';
          return;
        }
      }

      const r = RENDER.ringkasKeranjang(KATALOG, isi);

      // Baris yang variannya sudah hilang dari katalog dibuang dari simpanan,
      // tapi baru setelah pembeli diberi tahu -- lihat pesan di bawah.
      if (r.hilang.length) {
        tulisKeranjang(isi.filter(function (x) {
          return !r.hilang.some(function (h) { return h === x; });
        }));
      }

      const baris = r.baris.map(function (b) {
        return '<li class="k-baris" data-varian="' + b.varianId + '" data-giling="' +
            RENDER.esc(b.giling || '') + '">' +
          (b.foto
            ? '<img src="' + RENDER.esc(b.foto) + '" alt="" width="72" height="72" loading="lazy">'
            : '<span class="k-nofoto" aria-hidden="true"></span>') +
          '<div class="k-tulisan">' +
            '<a href="/produk/' + RENDER.esc(b.slug) + '/">' + RENDER.esc(b.nama) + '</a>' +
            '<p class="plat">' + RENDER.esc(b.ukuran) +
              (b.giling ? ' &middot; ' + RENDER.esc(b.giling) : '') + '</p>' +
            (b.hargaBiji ? '<p class="plat">Biji utuh, dihitung harga Premium.</p>' : '') +
            (b.lebihStok
              ? '<p class="k-peringatan">Sisa stok ' + b.stok + '. Jumlahnya akan kami sesuaikan.</p>'
              : '') +
          '</div>' +
          '<div class="k-jumlah">' +
            '<button type="button" class="k-kurang" aria-label="Kurangi jumlah">&minus;</button>' +
            '<span>' + b.qty + '</span>' +
            '<button type="button" class="k-tambah" aria-label="Tambah jumlah">+</button>' +
          '</div>' +
          '<div class="k-harga"><b>' + RENDER.rp(b.subtotal) + '</b>' +
            (b.qty > 1 ? '<span class="plat">' + RENDER.rp(b.harga) + ' / bungkus</span>' : '') +
          '</div>' +
          '<button type="button" class="k-buang" aria-label="Hapus dari keranjang">&times;</button>' +
        '</li>';
      }).join('');

      const waDasar = kotakKeranjang.dataset.wa;

      kotakKeranjang.innerHTML =
        (r.hilang.length
          ? '<p class="k-peringatan">' + r.hilang.length + ' barang dikeluarkan dari keranjang karena ' +
            'sudah tidak ada di katalog.</p>'
          : '') +
        '<ul class="k-daftar">' + baris + '</ul>' +
        RENDER.kakiKeranjang(r, waDasar, KATALOG.gratisOngkirDari);

      wireKeranjang();
    }

    function ubahBaris(li, fn) {
      const varianId = Number(li.dataset.varian);
      const giling = li.dataset.giling || null;
      const isi = bacaKeranjang();
      const idx = isi.findIndex(function (x) {
        return x.v === varianId && (x.g || null) === giling;
      });
      if (idx === -1) return;
      const hasil = fn(isi[idx]);
      if (hasil === null) isi.splice(idx, 1);
      tulisKeranjang(isi);
      gambarKeranjang();
    }

    function wireKeranjang() {
      kotakKeranjang.querySelectorAll('.k-tambah').forEach(function (b) {
        b.addEventListener('click', function () {
          ubahBaris(this.closest('.k-baris'), function (x) { x.q = (Number(x.q) || 1) + 1; });
        });
      });

      kotakKeranjang.querySelectorAll('.k-kurang').forEach(function (b) {
        b.addEventListener('click', function () {
          // Turun dari satu berarti keluar dari keranjang. Baris berjumlah nol
          // tidak berarti apa-apa dan cuma menunggu dihapus dua kali.
          ubahBaris(this.closest('.k-baris'), function (x) {
            const n = (Number(x.q) || 1) - 1;
            if (n < 1) return null;
            x.q = n;
          });
        });
      });

      kotakKeranjang.querySelectorAll('.k-buang').forEach(function (b) {
        b.addEventListener('click', function () {
          ubahBaris(this.closest('.k-baris'), function () { return null; });
        });
      });
    }

    // Keranjang yang diubah di tab lain digambar ulang dari sini, di dalam blok
    // ini: gambarKeranjang dideklarasikan di dalamnya, dan dalam mode ketat
    // fungsi di dalam blok tidak terlihat dari luar. Pendengar yang dulu
    // memanggilnya dari atas melempar ReferenceError, dan tab ini terus
    // menampilkan jumlah lama -- beserta tautan WhatsApp yang sudah basi.
    window.addEventListener('storage', function (e) {
      if (e.key === KUNCI_KERANJANG) gambarKeranjang();
    });

    gambarKeranjang();
  }
  // ---------------------------------------------------------------------------
  // Checkout
  // ---------------------------------------------------------------------------
  //
  // Semua angka datang dari RENDER.ringkasPesanan, satu-satunya tempat aturan
  // ongkir dan total ditulis. Yang dikerjakan di sini cuma mengumpulkan isian,
  // memanggilnya ulang tiap ada yang berubah, dan menggambar hasilnya.

  const kotakCheckout = document.getElementById('checkout-isi');
  if (kotakCheckout) {
    const KUNCI_ALAMAT = 'alamat-kirim';
    const KOLOM = ['nama', 'email', 'telepon', 'alamat', 'kota', 'provinsi', 'kode_pos', 'catatan'];
    let KATALOG_CO = null;
    let SENTUH = {};

    function bacaAlamat() {
      try { return JSON.parse(localStorage.getItem(KUNCI_ALAMAT) || '{}') || {}; }
      catch (e) { return {}; }
    }

    // Alamat disimpan supaya pembeli yang kembali tidak mengetik ulang. Tetap
    // di perambannya sendiri: tidak ada akun, dan sebelum dia menekan kirim
    // tidak ada satu pun datanya yang berpindah ke mana-mana.
    function tulisAlamat(a) {
      try { localStorage.setItem(KUNCI_ALAMAT, JSON.stringify(a)); } catch (e) {}
    }

    function isianSekarang() {
      const a = {};
      KOLOM.forEach(function (k) {
        const el = document.getElementById('co-' + k);
        a[k] = el ? el.value : (bacaAlamat()[k] || '');
      });
      return a;
    }

    function kotakIsian(k, label, nilai, galat, opsi) {
      const o = opsi || {};
      const isi = o.panjang
        ? '<textarea id="co-' + k + '" rows="3">' + RENDER.esc(nilai || '') + '</textarea>'
        : '<input id="co-' + k + '" type="' + (o.tipe || 'text') + '" value="' +
            RENDER.esc(nilai || '') + '"' + (o.mode ? ' inputmode="' + o.mode + '"' : '') + '>';
      return '<div class="co-kolom' + (galat ? ' salah' : '') + '" style="' + (o.lebar || '') + '">' +
        '<label for="co-' + k + '">' + label + '</label>' + isi +
        (galat ? '<p class="co-galat">' + RENDER.esc(galat) + '</p>' : '') +
      '</div>';
    }

    function pilihProvinsi(nilai, galat) {
      const zona = (KATALOG_CO.zona || []);
      const semua = [];
      zona.forEach(function (z) {
        (z.provinsi || []).forEach(function (p) { semua.push(p); });
      });
      semua.sort(function (a, b) { return a.localeCompare(b, 'id'); });

      // Tanpa satu pun zona hidup, tidak ada provinsi yang bisa dipilih. Lebih
      // baik mengatakannya daripada menyodorkan daftar kosong.
      if (semua.length === 0) {
        return '<div class="co-kolom"><label>Provinsi</label>' +
          '<p class="co-galat">Pengiriman belum dibuka. Hubungi kami lewat WhatsApp untuk memesan.</p></div>';
      }

      return '<div class="co-kolom' + (galat ? ' salah' : '') + '">' +
        '<label for="co-provinsi">Provinsi</label>' +
        '<select id="co-provinsi"><option value="">Pilih provinsi</option>' +
          semua.map(function (p) {
            return '<option value="' + RENDER.esc(p) + '"' +
              (p === nilai ? ' selected' : '') + '>' + RENDER.esc(p) + '</option>';
          }).join('') +
        '</select>' +
        (galat ? '<p class="co-galat">' + RENDER.esc(galat) + '</p>' : '') +
      '</div>';
    }

    function barisRingkas(r) {
      const o = r.ongkir;
      return '<ul class="co-ringkas">' +
        r.baris.map(function (b) {
          return '<li><span>' + RENDER.esc(b.nama) + ' ' + RENDER.esc(b.ukuran) +
            (b.giling ? ' &middot; ' + RENDER.esc(b.giling) : '') +
            ' &times;' + b.qty + '</span><b>' + RENDER.rp(b.subtotal) + '</b></li>';
        }).join('') +
        '<li class="co-antara"><span>Subtotal</span><b>' + RENDER.rp(r.subtotal) + '</b></li>' +
        '<li class="co-antara"><span>Ongkir' + (o ? ' ' + RENDER.esc(o.zona) + ' &middot; ' + o.kg + ' kg' : '') +
          '</span><b>' +
          (o ? (o.gratis ? 'Gratis' : RENDER.rp(o.ongkir)) : 'pilih provinsi dulu') +
          '</b></li>' +
        '<li class="co-total"><span>Total</span><b>' +
          (r.total === null ? '&mdash;' : RENDER.rp(r.total)) + '</b></li>' +
      '</ul>';
    }

    function gambarCheckout(periksa) {
      const isi = bacaKeranjang();

      if (isi.length === 0) {
        kotakCheckout.innerHTML =
          '<p class="plat">Keranjangmu kosong, jadi belum ada yang bisa dikirim.</p>' +
          '<p><a class="tombol amber" href="/shop/">Lihat katalog</a></p>';
        return;
      }

      const a = isianSekarang();
      const r = RENDER.ringkasPesanan(KATALOG_CO, isi, a, KATALOG_CO.zona, KATALOG_CO.gratisOngkirDari);
      const g = (periksa && periksa.galat) || {};

      // Kolom yang belum pernah disentuh tidak dimerahkan. Formulir yang sudah
      // merah sebelum diketik terasa seperti menuduh.
      const tampil = function (k) { return SENTUH[k] || (periksa && periksa.semua) ? g[k] : null; };

      kotakCheckout.innerHTML =
        '<div class="co-atur">' +
          '<form class="co-form" id="co-form" novalidate>' +
            '<div class="co-baris">' +
              kotakIsian('nama', 'Nama penerima', a.nama, tampil('nama')) +
              kotakIsian('telepon', 'Nomor WhatsApp', a.telepon, tampil('telepon'), { mode: 'tel' }) +
            '</div>' +
            kotakIsian('email', 'Email', a.email, tampil('email'), { tipe: 'email' }) +
            kotakIsian('alamat', 'Alamat lengkap', a.alamat, tampil('alamat'), { panjang: true }) +
            '<div class="co-baris">' +
              kotakIsian('kota', 'Kota atau kabupaten', a.kota, tampil('kota')) +
              pilihProvinsi(a.provinsi, tampil('provinsi')) +
              kotakIsian('kode_pos', 'Kode pos', a.kode_pos, tampil('kode_pos'), { mode: 'numeric' }) +
            '</div>' +
            kotakIsian('catatan', 'Catatan untuk kami (opsional)', a.catatan, null, { panjang: true }) +
          '</form>' +
          '<aside class="co-samping">' +
            '<h2>Pesananmu</h2>' +
            barisRingkas(r) +
            (r.baris.some(function (b) { return b.lebihStok; })
              ? '<p class="co-galat">Ada barang yang jumlahnya melebihi stok. Kurangi dulu di ' +
                '<a href="/keranjang/">keranjang</a>.</p>'
              : '') +
            '<button class="tombol amber" type="button" id="co-kirim">Kirim pesanan lewat WhatsApp</button>' +
            '<p class="co-catatan">Pembayaran langsung di website sedang disiapkan. Untuk sekarang ' +
              'pesananmu kami terima lewat WhatsApp, lengkap dengan alamat dan ongkirnya.</p>' +
            '<p class="co-catatan"><a href="/keranjang/">Ubah keranjang</a></p>' +
          '</aside>' +
        '</div>';

      wireCheckout(r);
    }

    function wireCheckout(r) {
      KOLOM.forEach(function (k) {
        const el = document.getElementById('co-' + k);
        if (!el) return;
        el.addEventListener('input', function () {
          const a = isianSekarang();
          tulisAlamat(a);
        });
        // Digambar ulang saat kotaknya ditinggalkan, bukan tiap huruf: menggambar
        // ulang di tengah pengetikan akan merebut kursor dari tangan orangnya.
        el.addEventListener('change', function () {
          SENTUH[k] = true;
          tulisAlamat(isianSekarang());
          gambarCheckout(RENDER.periksaAlamat(isianSekarang(), KATALOG_CO.zona));
        });
      });

      const kirim = document.getElementById('co-kirim');
      if (!kirim) return;
      kirim.addEventListener('click', function () {
        const a = isianSekarang();
        const periksa = RENDER.periksaAlamat(a, KATALOG_CO.zona);
        tulisAlamat(a);

        if (!periksa.ok) {
          periksa.semua = true;
          gambarCheckout(periksa);
          const salah = document.querySelector('.co-kolom.salah input, .co-kolom.salah select, .co-kolom.salah textarea');
          if (salah) salah.focus();
          return;
        }

        const ringkas = RENDER.ringkasPesanan(
          KATALOG_CO, bacaKeranjang(), periksa.bersih, KATALOG_CO.zona, KATALOG_CO.gratisOngkirDari);
        if (!ringkas.bolehLanjut) { gambarCheckout(periksa); return; }

        const dasar = kotakCheckout.dataset.wa;
        const pesan = RENDER.pesanCheckout(ringkas, periksa.bersih);
        window.open(dasar
          ? dasar + '?text=' + encodeURIComponent(pesan)
          : '/kontak/', '_blank', 'noopener');
      });
    }

    (async function () {
      try {
        const res = await fetch('/katalog.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error(String(res.status));
        KATALOG_CO = await res.json();
      } catch (e) {
        kotakCheckout.innerHTML =
          '<p class="plat">Katalog gagal dimuat, jadi harga dan ongkir belum bisa dihitung. ' +
          'Keranjangmu masih tersimpan &mdash; coba muat ulang halaman ini.</p>';
        return;
      }
      gambarCheckout(null);
    })();
  }
})();
