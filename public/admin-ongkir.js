/**
 * Tarif ongkos kirim per zona.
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

async function loadOngkirPage() {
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
