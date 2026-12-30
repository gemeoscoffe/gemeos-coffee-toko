/**
 * Menu Diskon & Promo: diskon harga, gratis ongkir, dan tulisannya di toko.
 *
 * Satu baris web_diskon satu promo. Harga di tabel varian tetap harga normal;
 * potongannya dihitung render.js waktu toko dibangun. Aturan yang sama dipakai
 * di halaman ini, jadi harga yang disebut di sini tidak mungkin berbeda dari
 * yang tayang.
 *
 * Diminta pemilik 30 Desember 2026. Sebelumnya diskon diketik lewat kolom harga
 * coret: dua angka di tiap ukuran, 27 ukuran, dan sekali lagi untuk
 * mengembalikannya.
 */

let DISKON = [];
let DISKON_DIMUAT = false;
let DISKON_HPP = {};   // SKU ke modal yang berlaku hari ini

const STATUS_PROMO = {
  berjalan:  'Berjalan',
  terjadwal: 'Belum mulai',
  berakhir:  'Sudah berakhir',
  mati:      'Mati'
};

function diskonHari() { return RENDER.hariWib(Date.now()); }

// Bentuk data yang dibaca aturan promo di render.js, dirakit dari yang sudah
// dimuat admin-katalog.js.
function diskonData() {
  return { produk: TOKO_PRODUK, varian: TOKO_VARIAN, kategori: TOKO_KATEGORI, produkKategori: TOKO_PK, diskon: DISKON };
}

async function loadDiskonPage() {
  const el = document.getElementById('diskon-potongan');
  if (!el) return;
  try {
    const [diskon, hpp] = await Promise.all([
      sbSelect('web_diskon', 'select=*&order=id'),
      sbSelect('hpp_master', 'select=sku,hpp,berlaku_mulai&order=berlaku_mulai.asc.nullsfirst')
    ]);
    DISKON = diskon;
    DISKON_DIMUAT = true;
    // Urut dari yang paling lama, jadi yang terakhir ditulis adalah modal
    // terbaru yang sudah berlaku.
    DISKON_HPP = {};
    hpp.forEach(function(h) {
      if (!h.berlaku_mulai || String(h.berlaku_mulai).slice(0, 10) <= diskonHari()) DISKON_HPP[h.sku] = Number(h.hpp);
    });
    renderDiskon();
    renderTokoKelola();
  } catch (err) {
    el.innerHTML = '<p class="peringatan">Gagal memuat: ' + esc(err.message) + '</p>';
  }
}

// Dipanggil tiap kali halamannya dibuka. Harga, nama, dan kategori diubah di
// menu Produk & Varian; tanpa digambar ulang, "untung paling tipis" di sini
// masih menghitung harga yang lama.
function segarkanDiskon() {
  if (DISKON_DIMUAT) renderDiskon();
}

// Kalimat galat, atau null kalau boleh disimpan. Database menolak hal yang sama
// (migrasi 0070), tapi pesannya di sana menyebut nama constraint.
function periksaPromo(p) {
  if (p.jenis === 'potongan') {
    const persen = Number(p.persen);
    if (!(persen > 0)) return 'Isi besar potongannya dalam persen, misalnya 5.';
    if (persen > 90) return 'Potongan paling besar 90%.';
  } else if (!(Number(p.minimal) > 0)) {
    return 'Isi belanja minimalnya dalam rupiah, misalnya 150000.';
  }
  if (p.mulai && p.selesai && p.selesai < p.mulai) return 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
  return null;
}

// Untung paling tipis di antara ukuran yang kena diskon ini. Diletakkan di
// sebelah kotak persennya karena di situlah keputusannya dibuat: 20% di House
// Blend 1 kg menyisakan Rp500, dan 25% sudah rugi.
function sisaTertipis(p) {
  const data = diskonData();
  let hasil = null;
  let rugi = 0;
  let tanpaModal = 0;
  TOKO_VARIAN.forEach(function(v) {
    if (v.aktif === false || !RENDER.kenaPromo(data, p, v)) return;
    const modal = DISKON_HPP[v.sku];
    if (!modal) { tanpaModal++; return; }
    const sisa = RENDER.hargaPotong(v.harga, p.persen) - modal;
    if (sisa < 0) rugi++;
    if (!hasil || sisa < hasil.sisa) {
      const produk = TOKO_PRODUK.find(function(x) { return x.id === v.produk_id; });
      hasil = { nama: (produk ? produk.nama + ' ' : '') + v.label_ukuran, sisa: sisa };
    }
  });
  return hasil ? { nama: hasil.nama, sisa: hasil.sisa, rugi: rugi, tanpaModal: tanpaModal } : null;
}

function renderSisa(p) {
  const s = sisaTertipis(p);
  if (!s) return '<p class="isian-bantuan jarak-atas">Belum ada ukuran yang kena, atau modalnya belum diisi di HPP.</p>';
  const belum = s.tanpaModal ? ' ' + s.tanpaModal + ' ukuran belum punya HPP, jadi tidak ikut dihitung.' : '';
  if (s.rugi) {
    return '<p class="peringatan jarak-atas">Rugi di ' + s.rugi + ' ukuran. Paling besar ' + esc(s.nama) + ': ' +
      fmtRp(-s.sisa) + ' di bawah modal per bungkus.' + belum + '</p>';
  }
  return '<p class="isian-bantuan jarak-atas">Untung paling tipis: ' + esc(s.nama) + ', sisa ' + fmtRp(s.sisa) +
    ' di atas modal per bungkus.' + belum + '</p>';
}

// Dipakai tabel varian di Produk & Varian: harga yang dilihat pembeli hari ini,
// atau null kalau ukuran itu tidak sedang diskon.
function hargaDiToko(v) {
  const jadi = RENDER.terapkanPromo(Object.assign(diskonData(), { varian: [v] }), diskonHari()).varian[0];
  return jadi.harga_coret === null ? null : jadi.harga;
}

function sasaranPromo(p) {
  return p.produk_id ? 'p:' + p.produk_id : p.kategori_id ? 'k:' + p.kategori_id : 'semua';
}

function kolomSasaran(teks) {
  const id = Number(String(teks).slice(2));
  return { kategori_id: /^k:/.test(teks) ? id : null, produk_id: /^p:/.test(teks) ? id : null };
}

function opsiSasaran(dipilih) {
  const opsi = function(nilai, nama) {
    return '<option value="' + nilai + '"' + (nilai === dipilih ? ' selected' : '') + '>' + esc(nama) + '</option>';
  };
  return opsi('semua', 'Semua kopi') +
    TOKO_KATEGORI.map(function(k) { return opsi('k:' + k.id, 'Kategori ' + k.nama); }).join('') +
    TOKO_PRODUK.map(function(x) { return opsi('p:' + x.id, x.nama); }).join('');
}

function renderPromoBaris(p, tampil) {
  const status = RENDER.statusPromo(p, diskonHari());
  const t = RENDER.tulisanPromo(diskonData(), p);
  const kotak = function(label, kolom, tipe, tambahan, kelas) {
    const nilai = p[kolom];
    const isi = nilai === null || nilai === undefined ? '' : tipe === 'number' ? Number(nilai) : String(nilai);
    return '<div class="isian ' + (kelas || 'isian-kecil') + '"><label>' + label + '</label>' +
      '<input class="promo-isian" type="' + tipe + '" data-id="' + p.id + '" data-kolom="' + kolom + '"' +
        (tambahan || '') + ' value="' + esc(isi) + '"></div>';
  };

  return '<div class="seksi-baris' + (status === 'berjalan' || status === 'terjadwal' ? '' : ' seksi-mati') + '">' +
    '<div class="seksi-kepala">' +
      '<span class="promo-status ' + status + '">' + STATUS_PROMO[status] + '</span>' +
      '<label class="toko-switch"><input type="checkbox" class="promo-aktif" data-id="' + p.id + '"' +
        (p.aktif ? ' checked' : '') + '> ' + (p.aktif ? 'Dinyalakan' : 'Dimatikan') + '</label>' +
      '<div class="seksi-kendali"><button class="btn-secondary btn-hapus promo-hapus" data-id="' + p.id + '">Hapus</button></div>' +
    '</div>' +
    '<div class="row isian-baris">' +
      (p.jenis === 'potongan'
        ? kotak('Potongan (%)', 'persen', 'number', ' min="1" max="90" step="0.5"') +
          '<div class="isian isian-kecil"><label>Berlaku untuk</label>' +
            '<select class="promo-isian" data-id="' + p.id + '" data-kolom="sasaran">' + opsiSasaran(sasaranPromo(p)) + '</select></div>'
        : kotak('Belanja minimal (Rp)', 'minimal', 'number', ' min="1000" step="1000"')) +
      kotak('Mulai (opsional)', 'mulai', 'date') +
      kotak('Selesai (opsional)', 'selesai', 'date') +
      kotak('Tulisan di toko', 'tulisan', 'text', ' maxlength="80" placeholder="' + esc(t.bawaan) + '"', 'isian-panjang') +
    '</div>' +
    (p.jenis === 'potongan' ? renderSisa(p) : '') +
    (status === 'berjalan' && !tampil
      ? '<p class="isian-bantuan jarak-atas"><b>Tidak tampil di toko:</b> ' + (p.jenis === 'potongan'
          ? 'ada diskon lain yang sama atau lebih besar, atau kopinya sedang disembunyikan.'
          : 'ada gratis ongkir lain dengan belanja minimal yang sama atau lebih rendah.') + '</p>'
      : '') +
  '</div>';
}

function renderDiskon() {
  // Yang disembunyikan pemilik dibuang dulu, sama seperti waktu toko dibangun.
  const data = RENDER.saringAktif(diskonData());
  const jalan = RENDER.terapkanPromo(data, diskonHari()).promo;
  const dari = function(jenis) { return DISKON.filter(function(p) { return p.jenis === jenis; }); };
  const isi = function(daftar, kosong) {
    return daftar.length ? daftar.map(function(p) { return renderPromoBaris(p, jalan.indexOf(p) !== -1); }).join('') : '<p class="muted jarak-atas">' + kosong + '</p>';
  };
  document.getElementById('diskon-potongan').innerHTML = isi(dari('potongan'), 'Belum ada diskon.');
  document.getElementById('diskon-ongkir').innerHTML = isi(dari('gratis_ongkir'), 'Belum ada gratis ongkir.');
  const sasaran = document.getElementById('diskon-sasaran');
  sasaran.innerHTML = opsiSasaran(sasaran.value || 'semua');

  document.getElementById('diskon-tampil').innerHTML = jalan.length
    ? '<ul class="promo-tampil">' + jalan.map(function(p) {
        const t = RENDER.tulisanPromo(data, p);
        return '<li><b>' + esc(t.judul) + '</b><span class="muted">' + esc(t.ket) + '</span></li>';
      }).join('') + '</ul>'
    : '<p class="muted">Tidak ada promo yang berjalan, jadi baris promonya tidak tampil di toko.</p>';

  wireDiskon();
}

function wireDiskon() {
  document.querySelectorAll('.promo-isian').forEach(function(i) {
    i.addEventListener('change', function() { simpanKolomPromo(Number(this.dataset.id), this.dataset.kolom, this.value); });
  });
  document.querySelectorAll('.promo-aktif').forEach(function(b) {
    b.addEventListener('change', function() { simpanKolomPromo(Number(this.dataset.id), 'aktif', this.checked); });
  });
  document.querySelectorAll('.promo-hapus').forEach(function(b) {
    b.addEventListener('click', function() { hapusPromo(Number(this.dataset.id)); });
  });
}

function statusDiskon(p) {
  return document.getElementById(p && p.jenis === 'gratis_ongkir' ? 'diskon-ongkir-status' : 'diskon-potongan-status');
}

async function simpanKolomPromo(id, kolom, nilai) {
  const p = DISKON.find(function(x) { return x.id === id; });
  if (!p) return;

  let badan = {};
  if (kolom === 'sasaran') badan = kolomSasaran(nilai);
  else if (kolom === 'aktif') badan.aktif = !!nilai;
  else {
    const teks = String(nilai).trim();
    badan[kolom] = teks === '' ? null : (kolom === 'persen' || kolom === 'minimal') ? Number(teks) : teks;
  }

  const galat = periksaPromo(Object.assign({}, p, badan));
  if (galat) {
    renderDiskon();   // kotaknya kembali ke angka yang tersimpan
    tokoStatus(statusDiskon(p), false, galat);
    return;
  }

  try {
    await sbWrite('PATCH', 'web_diskon', 'id=eq.' + id, badan);
    await loadDiskonPage();
    tokoStatus(statusDiskon(p), true, 'Tersimpan. Tekan Terbitkan ke Toko supaya tayang.');
  } catch (err) {
    renderDiskon();
    tokoStatus(statusDiskon(p), false, err.message);
  }
}

async function tambahPromo(jenis) {
  const awalan = jenis === 'potongan' ? 'diskon' : 'gratis';
  const kotak = function(nama) { return document.getElementById(awalan + '-' + nama); };
  const isi = {
    jenis: jenis,
    mulai: kotak('mulai').value || null,
    selesai: kotak('selesai').value || null
  };
  if (jenis === 'potongan') {
    isi.persen = Number(kotak('persen').value) || null;
    Object.assign(isi, kolomSasaran(kotak('sasaran').value));
  } else {
    isi.minimal = Number(kotak('minimal').value) || null;
  }

  const galat = periksaPromo(isi);
  if (galat) { tokoStatus(statusDiskon(isi), false, galat); return; }

  try {
    await sbWrite('POST', 'web_diskon', '', isi);
    if (jenis === 'potongan') kotak('sasaran').value = 'semua';
    [jenis === 'potongan' ? 'persen' : 'minimal', 'mulai', 'selesai'].forEach(function(n) { kotak(n).value = ''; });
    await loadDiskonPage();
    tokoStatus(statusDiskon(isi), true, 'Ditambahkan. Tekan Terbitkan ke Toko supaya tayang.');
  } catch (err) {
    tokoStatus(statusDiskon(isi), false, err.message);
  }
}

async function hapusPromo(id) {
  const p = DISKON.find(function(x) { return x.id === id; });
  if (!p || !confirm('Hapus promo "' + RENDER.tulisanPromo(diskonData(), p).judul + '"?')) return;
  try {
    await sbDelete('web_diskon', 'id=eq.' + id);
    await loadDiskonPage();
    tokoStatus(statusDiskon(p), true, 'Dihapus. Tekan Terbitkan ke Toko supaya tayang.');
  } catch (err) {
    tokoStatus(statusDiskon(p), false, err.message);
  }
}

document.addEventListener('DOMContentLoaded', function() {
  document.getElementById('diskon-tambah').addEventListener('click', function() { tambahPromo('potongan'); });
  document.getElementById('gratis-tambah').addEventListener('click', function() { tambahPromo('gratis_ongkir'); });
});
