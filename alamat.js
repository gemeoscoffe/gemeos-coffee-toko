/**
 * Alamat lama toko meneruskan pengunjung ke alamat yang sekarang.
 *
 * Dua proyek Cloudflare Pages membangun repo ini: `gemeoscoffee` (alamat utama)
 * dan `gemeos-coffee-toko` (alamat pertama, tautannya sudah tersebar). Tombol
 * Terbitkan hanya membangun yang utama, jadi yang lama tidak boleh menampilkan
 * katalognya sendiri: harganya akan tertinggal tanpa ada yang tahu.
 *
 * 302, bukan 301: browser menyimpan 301 selamanya, dan alamatnya masih bisa
 * pindah lagi kalau domain sungguhan dibeli.
 */

const PROYEK_LAMA = /(^|\.)gemeos-coffee-toko\.pages\.dev$/;

/** Isi berkas _redirects, atau null kalau build ini bukan untuk alamat lama. */
function aturanTerusan(alamatDeploy, tujuan) {
  let host;
  try { host = new URL(alamatDeploy).hostname; } catch (e) { return null; }
  return PROYEK_LAMA.test(host) ? '/* ' + tujuan + '/:splat 302\n' : null;
}

module.exports = { aturanTerusan };
