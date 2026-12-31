/**
 * Peta di formulir checkout: pembeli menandai titik rumahnya, lalu alamat dan
 * kecamatannya terisi sendiri.
 *
 * Petanya Leaflet dengan gambar OpenStreetMap, dan alamatnya dari Nominatim,
 * layanan alamat milik OpenStreetMap. Keduanya gratis tanpa kunci, dengan syarat:
 * sumbernya tertulis di peta, paling banyak satu pertanyaan per detik, dan tidak
 * ada pencarian otomatis tiap huruf. Karena itu pencariannya menunggu tombol.
 *
 * Titiknya tidak wajib. Peta yang gagal dimuat tidak menahan pesanan.
 */
(function (akar) {
  'use strict';

  const NOMINATIM = 'https://nominatim.openstreetmap.org/';
  const JEDA = 1100;
  const INDONESIA = [[-11, 95], [6, 141]];

  // -- Terjemahan jawaban peta ----------------------------------------------

  function bacaAlamatPeta(jawab) {
    const a = (jawab && jawab.address) || {};
    if (a.country_code !== 'id') return { alamat: '', cari: '', kota: '', nama: [] };
    const nama = [a.city_district, a.district, a.town, a.municipality, a.suburb, a.village].filter(Boolean);
    const pos = /^\d{5}$/.test(a.postcode || '') ? a.postcode : '';
    return {
      // Tanpa nama jalan yang tersisa cuma nama desa, dan itu bukan alamat.
      alamat: a.road ? [a.road, a.hamlet, a.village || a.suburb].filter(Boolean).join(', ') : '',
      cari: pos || nama[0] || '',
      kota: a.city || a.county || '',
      nama: nama
    };
  }

  function rata(s) {
    return String(s || '').toLowerCase()
      .replace(/\b(kota|kabupaten|kab|kecamatan|kec|administrasi|adm)\b/g, '').replace(/[^a-z]/g, '');
  }

  // Kode pos menunjuk satu kecamatan, jadi satu hasil sudah cukup. Nama tidak:
  // desa di dua kabupaten sering bernama sama. Yang tidak pasti dikembalikan
  // null, dan pembeli memilih sendiri.
  function pilihArea(daftar, p) {
    const sekota = (daftar || []).filter(function (a) { return !p.kota || rata(a.kota) === rata(p.kota); });
    const nama = p.nama.map(rata);
    const cocok = sekota.find(function (a) { return nama.indexOf(rata(a.kecamatan)) !== -1; });
    if (cocok) return cocok;
    return /^\d{5}$/.test(p.cari) && sekota.length === 1 ? sekota[0] : null;
  }

  // Satu jalan sering tercatat sebagai beberapa potong dengan nama yang persis
  // sama. Di daftar, pembeli tidak punya cara membedakannya.
  function tanpaKembar(daftar) {
    return daftar.filter(function (x, i) {
      return daftar.findIndex(function (y) { return y.display_name === x.display_name; }) === i;
    });
  }

  // -- Layanan alamat ---------------------------------------------------------

  let giliran = 0;
  async function tanyaPeta(jalur, isi, masihPerlu) {
    const nanti = Math.max(Date.now(), giliran);
    giliran = nanti + JEDA;
    if (nanti > Date.now()) await new Promise(function (r) { setTimeout(r, nanti - Date.now()); });
    if (!masihPerlu()) return null;
    const batal = new AbortController();
    const jam = setTimeout(function () { batal.abort(); }, 12000);
    try {
      const res = await fetch(NOMINATIM + jalur + '?' +
        new URLSearchParams(Object.assign({ format: 'jsonv2', 'accept-language': 'id' }, isi)), { signal: batal.signal });
      if (!res.ok) throw new Error(String(res.status));
      return await res.json();
    } finally { clearTimeout(jam); }
  }

  let janjiLeaflet = null;
  function muatLeaflet() {
    janjiLeaflet = janjiLeaflet || new Promise(function (jadi, gagal) {
      const gaya = document.createElement('link');
      gaya.rel = 'stylesheet';
      gaya.href = '/vendor/leaflet/leaflet.css';
      const skrip = document.createElement('script');
      skrip.src = '/vendor/leaflet/leaflet.js';
      skrip.onload = function () { jadi(akar.L); };
      skrip.onerror = function () { janjiLeaflet = null; gagal(new Error('leaflet')); };
      document.head.append(gaya, skrip);
    });
    return janjiLeaflet;
  }

  // -- Petanya ------------------------------------------------------------------

  const PETUNJUK = 'Cari tempatnya, ketuk peta, atau geser pinnya. Alamat dan kecamatannya ikut terisi.';

  /**
   * opsi.titik     titik tersimpan, 'lat,lng' atau kosong
   * opsi.simpan    dipanggil dengan titik baru, atau '' waktu dihapus
   * opsi.terapkan  menerima hasil bacaAlamatPeta, mengembalikan kalimat kabarnya
   *
   * Formulirnya digambar ulang utuh tiap ada yang berubah, jadi `wadah` dibuat
   * sekali di sini dan ditempelkan lagi oleh etalase.js.
   */
  function PetaCheckout(opsi) {
    const esc = akar.RENDER.esc;
    const wadah = document.createElement('div');
    wadah.className = 'co-kolom co-lokasi';
    wadah.innerHTML =
      '<div class="co-lokasi-atas"><label for="co-cari-peta">Titik lokasi di peta (opsional)</label>' +
        '<button type="button" class="co-kecil" id="co-gps">Pakai Lokasi Saya</button></div>' +
      '<div class="co-lokasi-cari"><input id="co-cari-peta" type="search" autocomplete="off" enterkeyhint="search" ' +
          'placeholder="Cari jalan, perumahan, atau patokan">' +
        '<button type="button" class="co-kecil" id="co-cari-titik">Cari Titik</button>' +
        '<ul class="co-saran" id="co-saran-peta" hidden></ul></div>' +
      '<div class="co-peta" id="co-peta"></div>' +
      '<p class="co-petunjuk"><span role="status" id="co-kabar-peta">' + PETUNJUK + '</span> ' +
        '<button type="button" class="co-ulang" id="co-hapus-titik" hidden>Hapus titik</button></p>';

    const bagian = function (id) { return wadah.querySelector('#' + id); };
    const kotak = bagian('co-cari-peta'), saran = bagian('co-saran-peta'), layar = bagian('co-peta');
    const kabarnya = bagian('co-kabar-peta'), tombolHapus = bagian('co-hapus-titik');
    let peta = null, pin = null, ke = 0, hasil = [];

    const kabar = function (t) { kabarnya.textContent = t; };
    const tutup = function () { saran.hidden = true; saran.innerHTML = ''; };

    function pasangPin(L, titik) {
      const letak = titik.split(',').map(Number);
      if (pin) pin.setLatLng(letak);
      else {
        pin = L.marker(letak, {
          draggable: true, autoPan: true, keyboard: false, title: 'Geser ke tempat yang tepat',
          icon: L.divIcon({ className: 'co-pin', iconSize: [34, 42], iconAnchor: [17, 40],
            html: '<svg viewBox="0 0 34 42" aria-hidden="true"><path d="M17 1.5C8.4 1.5 1.5 8.3 1.5 16.7 1.5 27.6 17 40.5 17 40.5s15.5-12.9 15.5-23.8C32.5 8.3 25.6 1.5 17 1.5Z"/><circle cx="17" cy="16.6" r="5.6"/></svg>' })
        }).addTo(peta);
        pin.on('dragend', function () { taruh(pin.getLatLng().lat, pin.getLatLng().lng); });
      }
      tombolHapus.hidden = false;
      return letak;
    }

    async function taruh(lat, lng, tambahan) {
      const titik = akar.RENDER.titikSah(lat + ',' + lng);
      const urutan = ++ke;
      tutup();
      if (!titik) {
        // Pin yang diseret ke luar negeri kembali ke titik yang tersimpan.
        if (pin && opsi.titik) pin.setLatLng(opsi.titik.split(',').map(Number));
        return kabar('Titiknya di luar Indonesia. Pilih tempat lain, ya.');
      }
      opsi.titik = titik;
      opsi.simpan(titik);
      const L = await muatPeta();
      if (!L || urutan !== ke) return;
      const letak = pasangPin(L, titik);
      if (peta.getZoom() < 15 || !peta.getBounds().contains(letak)) peta.setView(letak, Math.max(peta.getZoom(), 17));
      kabar('Mencari alamat titik ini...');
      let jawab = null;
      try {
        jawab = await tanyaPeta('reverse', { lat: titik.split(',')[0], lon: titik.split(',')[1], zoom: 18, addressdetails: 1 },
          function () { return urutan === ke; });
      } catch (e) {}
      if (urutan !== ke) return;
      const kalimat = await opsi.terapkan(bacaAlamatPeta(jawab));
      if (urutan === ke) kabar((tambahan ? tambahan + ' ' : '') + kalimat);
    }

    function hapus(kalimat) {
      ke++;
      opsi.titik = '';
      if (pin) { pin.remove(); pin = null; }
      tombolHapus.hidden = true;
      kabar(kalimat || PETUNJUK);
      opsi.simpan('');
    }

    let janjiPeta = null;
    function muatPeta() {
      janjiPeta = janjiPeta || muatLeaflet().then(function (L) {
        // Roda tetikus tidak memperbesar peta: di tengah formulir, yang menggulir
        // halaman akan tersangkut di sini.
        peta = L.map(layar, { scrollWheelZoom: false }).fitBounds(INDONESIA);
        peta.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
        }).addTo(peta);
        // Dari jauh, satu ketukan bisa meleset puluhan kilometer.
        peta.on('click', function (e) {
          if (peta.getZoom() >= 14) return taruh(e.latlng.lat, e.latlng.lng);
          peta.setView(e.latlng, Math.min(peta.getZoom() + 4, 15));
          kabar('Perbesar sampai jalanmu terlihat, lalu ketuk tempatnya.');
        });
        if (opsi.titik) {
          peta.setView(pasangPin(L, opsi.titik), 17);
          kabar('Titikmu tersimpan. Geser pinnya kalau kurang pas.');
        }
        return L;
      }, function () {
        janjiPeta = null;
        layar.hidden = true;
        kabar('Petanya tidak bisa dimuat. Lanjut saja, titiknya tidak wajib.');
        return null;
      });
      return janjiPeta;
    }

    async function cari() {
      const teks = kotak.value.trim();
      if (teks.length < 3) { kotak.focus(); return kabar('Ketik nama jalan, perumahan, atau patokannya dulu.'); }
      const urutan = ++ke;
      kabar('Mencari...');
      try {
        hasil = await tanyaPeta('search', { q: teks, limit: 5, countrycodes: 'id' }, function () { return urutan === ke; });
      } catch (e) { hasil = null; }
      if (urutan !== ke) return;
      if (!hasil) return kabar('Pencarian peta sedang tidak bisa dipakai. Ketuk petanya langsung, ya.');
      hasil = tanpaKembar(hasil);
      if (!hasil.length) return kabar('Tidak ketemu. Coba nama jalan dengan nama kotanya, atau ketuk petanya langsung.');
      if (hasil.length === 1) return taruh(hasil[0].lat, hasil[0].lon);
      saran.innerHTML = hasil.map(function (x, i) {
        return '<li><button type="button" class="co-area" data-ke="' + i + '">' + esc(x.display_name) + '</button></li>';
      }).join('');
      saran.hidden = false;
      kabar('Pilih tempat yang benar dari daftarnya.');
    }

    bagian('co-cari-titik').addEventListener('click', cari);
    kotak.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); cari(); }
      if (e.key === 'Escape') tutup();
      const pertama = saran.querySelector('button');
      if (e.key === 'ArrowDown' && pertama) { e.preventDefault(); pertama.focus(); }
    });
    kotak.addEventListener('input', tutup);
    saran.addEventListener('click', function (e) {
      const b = e.target.closest('.co-area');
      if (b) taruh(hasil[b.dataset.ke].lat, hasil[b.dataset.ke].lon);
    });
    tombolHapus.addEventListener('click', function () { hapus(); });
    bagian('co-gps').addEventListener('click', function () {
      if (!navigator.geolocation) return kabar('Peramban ini tidak bisa membaca lokasi. Cari tempatnya atau ketuk peta, ya.');
      kabar('Membaca lokasimu...');
      navigator.geolocation.getCurrentPosition(function (p) {
        taruh(p.coords.latitude, p.coords.longitude,
          p.coords.accuracy > 200 ? 'Lokasinya baru perkiraan, geser pinnya ke tempat yang tepat.' : '');
      }, function (e) {
        kabar(e.code === 1 ? 'Izin lokasinya ditolak. Cari tempatnya atau ketuk peta, ya.'
          : 'Lokasimu belum terbaca. Cari tempatnya atau ketuk peta, ya.');
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    });

    // Petanya baru diunduh waktu hampir terlihat.
    if (akar.IntersectionObserver) {
      const intai = new IntersectionObserver(function (x) {
        if (x.some(function (y) { return y.isIntersecting; })) { intai.disconnect(); muatPeta(); }
      }, { rootMargin: '250px' });
      intai.observe(layar);
    } else muatPeta();

    return {
      wadah: wadah,
      hapus: hapus,
      // Kecamatan yang dipilih dari daftar menggeser petanya ke sana, tanpa pin.
      keDaerah: async function (teks) {
        if (opsi.titik || !peta) return;
        const urutan = ++ke;
        try {
          const x = await tanyaPeta('search', { q: teks, limit: 1, countrycodes: 'id' }, function () { return urutan === ke; });
          if (urutan === ke && x && x.length) peta.setView([Number(x[0].lat), Number(x[0].lon)], 14);
        } catch (e) {}
      }
    };
  }

  const API = { bacaAlamatPeta: bacaAlamatPeta, pilihArea: pilihArea, tanpaKembar: tanpaKembar, PetaCheckout: PetaCheckout };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else akar.PETA = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
