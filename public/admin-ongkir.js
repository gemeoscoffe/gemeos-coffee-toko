/**
 * Ongkos kirim: tarif asli kurir lewat Biteship, dan tarif per zona sebagai
 * cadangannya.
 *
 * Bagian zona:
 *
 * Tarifnya angka yang diketik pemilik, bukan tarif asli kurir. Konsekuensinya
 * ditanggung toko: kalau tarif asli lebih mahal dari yang diketik di sini,
 * selisihnya keluar dari margin, dan tidak ada yang akan memberitahu. Karena
 * itu halaman ini menampilkan tarifnya sebagai rupiah utuh, bukan angka polos
 * -- salah satu nol lebih atau kurang adalah kesalahan yang paling mahal dan
 * paling mudah dilakukan di sini.
 *
 * Zona yang mati berarti daerah itu tidak dilayani: checkout akan mengatakan
 * ongkirnya belum bisa dihitung ke sana, bukan diam-diam menagih nol.
 */

let ONGKIR_ZONA = [];

// Setelan ongkir otomatis: satu baris, dibaca fungsi `ongkir` di Supabase.
let BITESHIP = null;

// Hanya kurir paket. Kurir instan butuh titik peta, yang tidak ditanyakan di
// checkout.
const KURIR_BITESHIP = [
  ['jne', 'JNE'], ['sicepat', 'SiCepat'], ['jnt', 'J&T'], ['anteraja', 'AnterAja'], ['idexpress', 'ID Express'],
  ['ninja', 'Ninja'], ['lion', 'Lion Parcel'], ['tiki', 'TIKI'], ['pos', 'POS Indonesia'], ['sap', 'SAP']
];

async function loadBiteship() {
  const el = document.getElementById('biteship-isi');
  if (!el) return;
  try {
    BITESHIP = (await sbSelect('web_biteship', 'select=*&id=eq.1'))[0] || null;
    renderBiteship();
  } catch (err) {
    el.innerHTML = '<p class="peringatan">Gagal memuat: ' + esc(err.message) + '</p>';
  }
}

// Sakelar yang hijau belum tentu berarti pembeli melihat tarif kurir, jadi yang
// ditulis adalah apa yang sedang dipakai checkout dan sebabnya.
function kabarBiteship(b) {
  const zona = ' Checkout memakai tarif per zona.';
  if (!b.aktif) return { beres: false, teks: 'Ongkir otomatis dimatikan.' + zona };
  if (!b.kode_pos_asal) return { beres: false, teks: 'Kode pos asal belum diisi.' + zona };
  if (b.masalah) {
    return { beres: false, teks: b.masalah + ' Selama itu checkout memakai tarif per zona.' };
  }
  return { beres: true, teks: 'Checkout memakai tarif asli kurir.' };
}

function renderBiteship() {
  const el = document.getElementById('biteship-isi');
  if (!el) return;
  if (!BITESHIP) {
    el.innerHTML = '<p class="muted">Setelannya belum ada di database.</p>';
    return;
  }

  const kabar = kabarBiteship(BITESHIP);
  const dipakai = BITESHIP.kurir || [];
  el.innerHTML =
    '<p class="' + (kabar.beres ? 'muted' : 'peringatan') + '">' + esc(kabar.teks) + '</p>' +
    '<div class="baris-tombol"><label class="toko-switch"><input type="checkbox" id="biteship-aktif"' +
      (BITESHIP.aktif ? ' checked' : '') + '> Pakai tarif asli kurir</label></div>' +
    '<div class="baris-tombol"><div class="isian"><label for="biteship-pos">Kode pos asal pengiriman</label>' +
      '<input id="biteship-pos" class="isian-uang" inputmode="numeric" maxlength="5" placeholder="5 angka" value="' +
      esc(BITESHIP.kode_pos_asal || '') + '"></div></div>' +
    '<div class="baris-tombol" role="group" aria-label="Kurir yang ditawarkan">' +
      KURIR_BITESHIP.map(function(k) {
        return '<label class="toko-switch"><input type="checkbox" class="biteship-kurir" value="' + k[0] + '"' +
          (dipakai.indexOf(k[0]) !== -1 ? ' checked' : '') + '> ' + k[1].replace('&', '&amp;') + '</label>';
      }).join('') + '</div>' +
    '<div class="baris-tombol"><button class="btn-primary" id="biteship-simpan">Simpan</button></div>';

  const tombol = document.getElementById('biteship-simpan');
  if (tombol) tombol.addEventListener('click', simpanBiteship);
}

function periksaBiteship(kodePos, kurir, aktif) {
  const pos = String(kodePos || '').trim();
  if ((aktif || pos) && !/^[0-9]{5}$/.test(pos)) return { galat: 'Kode pos asal harus 5 angka.' };
  if (!kurir.length) return { galat: 'Pilih minimal satu kurir.' };
  // Masalah yang tercatat dihapus supaya checkout langsung mencoba lagi, bukan
  // menunggu jedanya habis.
  return { isi: { aktif: aktif, kode_pos_asal: pos || null, kurir: kurir, masalah: null, masalah_sampai: null } };
}

async function simpanBiteship() {
  const status = document.getElementById('biteship-status');
  const kurir = Array.from(document.querySelectorAll('.biteship-kurir'))
    .filter(function(k) { return k.checked; }).map(function(k) { return k.value; });
  const hasil = periksaBiteship(document.getElementById('biteship-pos').value, kurir,
    document.getElementById('biteship-aktif').checked);
  if (hasil.galat) return tokoStatus(status, false, hasil.galat);

  try {
    // Bukan sbWrite: itu menandai toko perlu diterbitkan ulang, padahal setelan
    // ini dibaca langsung waktu pembeli membuka checkout.
    const res = await fetch(SUPABASE_URL + '/rest/v1/web_biteship?id=eq.1', {
      method: 'PATCH',
      headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
      body: JSON.stringify(hasil.isi)
    });
    if (!res.ok) throw await sbError(res, 'web_biteship PATCH gagal');
    if (!(await res.json()).length) throw new Error('Tidak tersimpan. Masuk ulang, lalu coba lagi.');
    tokoStatus(status, true, 'Tersimpan.');
    await loadBiteship();
  } catch (err) {
    tokoStatus(status, false, err.message);
  }
}

async function loadOngkirPage() {
  loadBiteship();
  const el = document.getElementById('ongkir-table');
  if (!el) return;
  el.innerHTML = '<p class="muted">Memuat...</p>';

  try {
    ONGKIR_ZONA = await sbSelect('web_ongkir_zona', 'select=*&order=urutan,nama');
    renderOngkir();
  } catch (err) {
    el.innerHTML = '<p class="peringatan">Gagal memuat: ' + esc(err.message) + '</p>';
  }
}

function renderOngkir() {
  const el = document.getElementById('ongkir-table');
  if (!el) return;

  const belum = ONGKIR_ZONA.filter(function(z) { return z.aktif && Number(z.tarif_per_kg) <= 0; });

  el.innerHTML =
    // Zona hidup bertarif nol adalah gratis ongkir yang tidak disengaja. Kalau
    // memang ingin gratis, tempatnya menu Diskon & Promo -- bukan tarif nol,
    // yang tidak terlihat sebagai keputusan dari mana pun.
    (belum.length
      ? '<p class="peringatan">' + belum.length +
        ' zona sudah tampil tapi tarifnya masih nol &mdash; pembeli di sana akan dikirimi gratis.</p>'
      : '') +
    // Di HP tabel ini digambar sebagai kartu, dan `data-label` jadi nama kolomnya --
    // tanpa itu kotak tarif dan kotak urutan tampil sebagai dua angka tanpa nama.
    '<div class="table-scroll"><table class="tabel-kartu"><thead><tr>' +
      '<th>Zona</th><th class="num">Tarif per kg</th><th class="num">Urutan</th>' +
      '<th>Provinsi</th><th>Dipakai</th></tr></thead><tbody>' +
    ONGKIR_ZONA.map(function(z) {
      return '<tr>' +
        '<td class="sel-judul" data-label="Zona"><b>' + esc(z.nama) + '</b></td>' +
        '<td class="num" data-label="Tarif per kg"><div class="sel-isi">' +
          '<input class="ongkir-tarif isian-uang" data-id="' + z.id + '" type="number" min="0" ' +
          'step="500" value="' + Number(z.tarif_per_kg) + '">' +
          '<div class="muted kecil">' + fmtRp(Number(z.tarif_per_kg)) + '</div></div></td>' +
        '<td class="num" data-label="Urutan"><input class="ongkir-urutan isian-angka" data-id="' + z.id + '" type="number" ' +
          'value="' + Number(z.urutan) + '"></td>' +
        '<td class="muted kecil sel-provinsi" data-label="Provinsi">' +
          esc((z.provinsi || []).join(', ')) + '</td>' +
        '<td data-label="Dipakai"><label class="toko-switch"><input type="checkbox" class="ongkir-aktif" data-id="' + z.id + '"' +
          (z.aktif ? ' checked' : '') + '> ' + (z.aktif ? 'Dipakai' : 'Tidak dilayani') + '</label></td>' +
      '</tr>';
    }).join('') + '</tbody></table></div>';

  wireOngkir();
}

function wireOngkir() {
  const status = document.getElementById('ongkir-status');

  document.querySelectorAll('.ongkir-tarif').forEach(function(i) {
    i.addEventListener('change', function() {
      simpanZona(Number(this.dataset.id), { tarif_per_kg: Number(this.value) || 0 }, status);
    });
  });

  document.querySelectorAll('.ongkir-urutan').forEach(function(i) {
    i.addEventListener('change', function() {
      simpanZona(Number(this.dataset.id), { urutan: Number(this.value) || 0 }, status);
    });
  });

  document.querySelectorAll('.ongkir-aktif').forEach(function(b) {
    b.addEventListener('change', function() {
      simpanZona(Number(this.dataset.id), { aktif: this.checked }, status);
    });
  });
}

async function simpanZona(id, badan, status) {
  try {
    await sbWrite('PATCH', 'web_ongkir_zona', 'id=eq.' + id, badan);
    tokoStatus(status, true, 'Tersimpan.');
    await loadOngkirPage();
  } catch (err) {
    tokoStatus(status, false, err.message);
    await loadOngkirPage();
  }
}
